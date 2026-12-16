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

  it('hides finance cards and does not request finance data without Finance READ', async () => {
    granted.set = new Set(ALL.filter((p) => !p.startsWith('Finance')))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).not.toContain('Total Funds')
    expect(wrapper.text()).not.toContain('Financial Stream')
    expect(svc.getFinanceTrends).not.toHaveBeenCalled()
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

  it('shows an empty state and requests nothing without permissions', async () => {
    granted.set = new Set()
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('Permission denied')
    expect(wrapper.text()).not.toContain('Contact your administrator.')
    expect(svc.getSummary).not.toHaveBeenCalled()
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
    expect(wrapper.text()).toContain('No events registered yet')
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
