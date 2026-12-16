import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
const push = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

import NotificationCard from './NotificationCard.vue'

const NOW = new Date(2026, 5, 15, 12)
const at = (hoursAgo: number): string =>
  new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString()
const activities = [
  { id: '1', type: 'request' as const, title: 'Requested refreshments', occurredAt: at(0.2) },
  {
    id: '2',
    type: 'approval' as const,
    title: 'Budget approved',
    detail: 'By the President',
    occurredAt: at(2),
  },
  { id: '3', type: 'member' as const, title: 'Alex joined', occurredAt: at(18) },
  { id: '4', type: 'event' as const, title: 'Old news', occurredAt: at(100) },
]
const mountCard = (props: Record<string, unknown>) =>
  mount(NotificationCard, {
    props: { activities: null, now: NOW, ...props },
    global: { plugins: [PrimeVue] },
  })

describe('NotificationCard', () => {
  it('groups activities by day', () => {
    const wrapper = mountCard({ activities })
    const headings = wrapper.findAll('h4').map((h) => h.text())
    expect(headings).toEqual(['Today', 'Yesterday', 'Earlier'])
    expect(wrapper.text()).toContain('Requested refreshments')
    expect(wrapper.text()).toContain('By the President')
    expect(wrapper.text()).toContain('12m ago')
    expect(wrapper.text()).toContain('2h ago')
  })

  it('hides View All by default', () => {
    expect(mountCard({ activities }).text()).not.toContain('View All')
  })

  it('shows View All when allowed and navigates to /activities', async () => {
    const wrapper = mountCard({ activities, canViewAll: true })
    const button = wrapper.findAll('button').find((b) => b.text().includes('View All'))
    expect(button).toBeDefined()
    await button!.trigger('click')
    expect(push).toHaveBeenCalledWith('/activities')
  })

  it('has no Live badge', () => {
    expect(mountCard({ activities }).text()).not.toContain('Live')
  })

  it('shows the empty state', () => {
    expect(mountCard({ activities: [], status: 'empty' }).text()).toContain('No recent activity')
  })
})
