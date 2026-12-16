import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RecentEventsCard from './RecentEventsCard.vue'
import type { DashboardEventDto } from '../types/dashboard.types'

const push = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

const NOW = new Date(2026, 5, 15, 12)
const event = (
  id: string,
  name: string,
  status: DashboardEventDto['status'],
  s: string,
  e: string,
): DashboardEventDto => ({
  id,
  name,
  eventTypeName: 'Community Event',
  startDate: s,
  endDate: e,
  status,
})
const events = [
  event('1', 'Past Meet', 'Scheduled', '2026-06-01', '2026-06-02'),
  event('2', 'Today Drive', 'Scheduled', '2026-06-15', '2026-06-16'),
  event('3', 'Future Talk', 'Scheduled', '2026-07-01', '2026-07-02'),
  event('4', 'Called Off', 'Cancelled', '2026-06-15', '2026-06-16'),
]
const mountCard = (props: Record<string, unknown>) =>
  mount(RecentEventsCard, {
    props: { events: null, now: NOW, ...props },
    global: { plugins: [PrimeVue] },
  })

beforeEach(() => push.mockReset())

describe('RecentEventsCard', () => {
  it('renders the given events with derived status badges', () => {
    const text = mountCard({ events }).text()
    expect(text).toContain('Past Meet')
    expect(text).toContain('Completed')
    expect(text).toContain('Ongoing')
    expect(text).toContain('Upcoming')
    expect(text).toContain('Cancelled')
  })

  it('shows the empty state', () => {
    expect(mountCard({ events: [], status: 'empty' }).text()).toContain('No events registered yet')
  })

  it('shows an error with Retry that emits retry', async () => {
    const wrapper = mountCard({ events: null, status: 'error', error: 'Boom' })
    expect(wrapper.text()).toContain('Boom')
    await wrapper.find('[data-testid="widget-error"] button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('navigates to /events from View All', async () => {
    const wrapper = mountCard({ events })
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('View All'))!
      .trigger('click')
    expect(push).toHaveBeenCalledWith('/events')
  })
})
