import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import DashboardView from './DashboardView.vue'

const granted = vi.hoisted(() => ({ set: new Set<string>() }))
const svc = vi.hoisted(() => ({
  getSummary: vi.fn(),
  getFinanceTrends: vi.fn(),
  getEvents: vi.fn(),
  getActivities: vi.fn(),
  getTournaments: vi.fn(),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
const session = vi.hoisted(() => ({ userRoles: ['Staff'] }))
vi.mock('@/core/permissions/permissionStore', () => ({ usePermissionStore: () => session }))
vi.mock('@/core/permissions/permissionChecker', () => ({
  // Grants are written as `Name:ACTION`; the checker receives module IDs
  canPerformAction: (id: string, p: string) =>
    granted.set.has(
      `${({ '1': 'Dashboard', '2': 'RolesAndAccess', '3': 'Events', '4': 'Committee', '5': 'Approvals', '6': 'Finance' } as Record<string, string>)[id]}:${p}`,
    ),
}))
vi.mock('../services/dashboard.services', () => ({ dashboardService: svc }))

const ALL = [
  'Dashboard:READ',
  'Events:READ',
  'Events:CREATE',
  'Finance:READ',
  'RolesAndAccess:READ',
  'Committee:READ',
  'Approvals:APPROVEREJECT',
]
const summary = {
  totalEvents: 52,
  eventsPreviousPeriod: 50,
  totalFunds: 124000,
  fundsPreviousPeriod: 114300,
  activeMembers: 128,
  newMembersThisMonth: 12,
  pendingReviews: 6,
  urgentReviews: 2,
  sparks: { events: [], funds: [], members: [], reviews: [] },
}
const mountView = () =>
  mount(DashboardView, { global: { plugins: [PrimeVue], stubs: { Chart: true } } })

beforeEach(() => {
  granted.set = new Set(ALL)
  session.userRoles = ['Staff']
  vi.stubEnv('VITE_USE_MOCK_API', 'true')
  svc.getSummary.mockResolvedValue(summary)
  svc.getFinanceTrends.mockResolvedValue({
    months: [{ month: '2026-01', contributions: 1, sponsorships: 1, eventExpenses: 1 }],
  })
  svc.getEvents.mockResolvedValue([])
  svc.getActivities.mockResolvedValue([])
  svc.getTournaments.mockResolvedValue([])
})
afterEach(() => {
  vi.unstubAllEnvs()
  Object.values(svc).forEach((fn) => fn.mockReset())
})

describe('DashboardView', () => {
  it('renders KPI values and calculated trends', async () => {
    const wrapper = mountView()
    await flushPromises()
    const text = wrapper.text()
    expect(text).toContain('Total Events')
    expect(text).toContain('52')
    expect(text).toContain('₹ 1.24 L')
    expect(text).toContain('+8.5%')
    expect(text).toContain('+4%')
    expect(text).toContain('+12 new')
    expect(text).toContain('2 urgent')
    expect(text).not.toContain('Live')
  })

  it.each([
    ['Events:READ', ['Total Events', 'Recent Events']],
    ['Finance:READ', ['Total Funds', 'Financial Stream']],
    ['RolesAndAccess:READ', ['Active Members']],
    ['Approvals:APPROVEREJECT', ['Pending Reviews']],
  ])('shows only the cards %s allows', async (grant, shown) => {
    const titles = [
      'Total Events',
      'Recent Events',
      'Total Funds',
      'Financial Stream',
      'Active Members',
      'Pending Reviews',
    ]
    granted.set = new Set(['Dashboard:READ', grant])
    const wrapper = mountView()
    await flushPromises()
    expect(titles.filter((title) => wrapper.text().includes(title))).toEqual(shown)
    expect(svc.getFinanceTrends).toHaveBeenCalledTimes(grant === 'Finance:READ' ? 1 : 0)
    expect(svc.getEvents).toHaveBeenCalledTimes(grant === 'Events:READ' ? 1 : 0)
  })

  it('shows Recent Activity and requests no module data with only Dashboard READ', async () => {
    granted.set = new Set(['Dashboard:READ'])
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('Recent Activity')
    expect(wrapper.text()).not.toContain('Key figures')
    expect(svc.getActivities).toHaveBeenCalledTimes(1)
    for (const fn of [svc.getSummary, svc.getEvents, svc.getFinanceTrends])
      expect(fn).not.toHaveBeenCalled()
  })

  it('hides Recent Activity from a user who is only a Normal User', async () => {
    session.userRoles = ['Normal User']
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('Total Events')
    expect(wrapper.text()).not.toContain('Recent Activity')
    expect(svc.getActivities).not.toHaveBeenCalled()
  })

  it('shows View All on Recent Activity only with Dashboard READ', async () => {
    svc.getActivities.mockResolvedValue([
      { id: 'a1', type: 'request', title: 'Did a thing', occurredAt: new Date().toISOString() },
    ])
    const viewAll = (w: ReturnType<typeof mountView>) =>
      w.findAll('button').filter((b) => b.text().includes('View All'))
    const allowed = mountView()
    await flushPromises()
    expect(viewAll(allowed)).toHaveLength(1)
    granted.set = new Set(ALL.filter((p) => p !== 'Dashboard:READ'))
    const denied = mountView()
    await flushPromises()
    expect(viewAll(denied)).toHaveLength(0)
  })

  it('a failing widget shows Retry while the others keep their data', async () => {
    svc.getEvents.mockRejectedValue(new Error('Events down'))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('Events down')
    expect(wrapper.text()).toContain('52')
    svc.getEvents.mockResolvedValue([])
    svc.getSummary.mockClear()
    await wrapper.find('[data-testid="widget-error"] button').trigger('click')
    await flushPromises()
    expect(svc.getEvents).toHaveBeenCalledTimes(2)
    expect(svc.getSummary).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('No records found')
  })

  it('requests tournaments in mock mode, and shows Coming Soon without requesting otherwise', async () => {
    mountView()
    await flushPromises()
    expect(svc.getTournaments).toHaveBeenCalledTimes(1)
    svc.getTournaments.mockClear()
    vi.stubEnv('VITE_USE_MOCK_API', 'false')
    const wrapper = mountView()
    await flushPromises()
    expect(svc.getTournaments).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Coming Soon')
  })
})
