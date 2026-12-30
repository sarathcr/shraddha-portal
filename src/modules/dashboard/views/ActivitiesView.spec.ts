import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ActivitiesView from './ActivitiesView.vue'

const svc = vi.hoisted(() => ({ getActivities: vi.fn() }))
const push = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('../services/dashboard.services', () => ({ dashboardService: svc }))

const activity = (id: string, type: string, title: string, detail?: string) => ({
  id,
  type,
  title,
  detail,
  occurredAt: '2026-11-06T09:17:00Z',
})
const mountView = async () => {
  const wrapper = mount(ActivitiesView, { global: { plugins: [PrimeVue] } })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  push.mockReset()
  svc.getActivities
    .mockReset()
    .mockResolvedValue([
      activity('1', 'request', 'Refreshments requested', 'For the camp'),
      activity('2', 'approval', 'Budget approved'),
      activity('3', 'something-new', 'Unknown kind'),
    ])
})

describe('ActivitiesView', () => {
  it('lists activities with their detail, type and IST time', async () => {
    const text = (await mountView()).text()
    expect(svc.getActivities).toHaveBeenCalledWith()
    expect(text).toContain('Refreshments requested')
    expect(text).toContain('For the camp')
    expect(text).toMatch(/06 Nov 2026, 02:47 pm/i)
    expect(text).toContain('Other')
  })

  it('filters by type tab', async () => {
    const wrapper = await mountView()
    await wrapper.find('[data-testid="filter-activity-approval"]').trigger('click')
    expect(wrapper.text()).toContain('Budget approved')
    expect(wrapper.text()).not.toContain('Refreshments requested')
    await wrapper.find('[data-testid="filter-activity-fund"]').trigger('click')
    expect(wrapper.find('[data-testid="empty-activities-state"]').exists()).toBe(true)
  })

  it('searches titles and details', async () => {
    const wrapper = await mountView()
    await wrapper.find('[data-testid="activity-search-input"]').setValue('camp')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('Refreshments requested')
    expect(wrapper.text()).not.toContain('Budget approved')
  })

  it('switches to cards', async () => {
    const wrapper = await mountView()
    await wrapper.find('[data-testid="view-mode-card"]').trigger('click')
    expect(wrapper.find('[data-testid="activities-card-grid"]').text()).toContain('Budget approved')
  })

  it('shows an error with Retry', async () => {
    svc.getActivities.mockRejectedValueOnce(new Error('Down'))
    const wrapper = await mountView()
    expect(wrapper.text()).toContain('Down')
    await wrapper.find('[data-testid="activities-error-state-retry"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Budget approved')
  })

  it('goes back to the dashboard', async () => {
    const wrapper = await mountView()
    await wrapper.find('[data-testid="page-layout-back"]').trigger('click')
    expect(push).toHaveBeenCalledWith('/dashboard')
  })
})
