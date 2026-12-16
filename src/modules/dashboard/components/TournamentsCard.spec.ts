import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import TournamentsCard from './TournamentsCard.vue'

const tournaments = [
  {
    id: '1',
    title: 'Badminton Cup',
    startDate: '2026-07-10',
    endDate: '2026-08-20',
    progress: 68,
    status: 'In Progress' as const,
    participantsCount: 32,
  },
]
const mountCard = (props: Record<string, unknown>) =>
  mount(TournamentsCard, {
    props: { enabled: true, tournaments: null, ...props },
    global: { plugins: [PrimeVue] },
  })

describe('TournamentsCard', () => {
  it('lists tournaments with a labelled progress bar when enabled', () => {
    const wrapper = mountCard({ enabled: true, tournaments })
    expect(wrapper.text()).toContain('Badminton Cup')
    expect(wrapper.text()).toContain('32 Teams')
    expect(wrapper.text()).toContain('68%')
    expect(wrapper.find('[role="progressbar"]').attributes('aria-label')).toBe(
      'Badminton Cup progress 68%',
    )
  })

  it('has no View All when enabled (no tournaments route exists)', () => {
    expect(mountCard({ enabled: true, tournaments }).text()).not.toContain('View All')
  })

  it('shows Coming Soon with no actions when disabled', () => {
    const wrapper = mountCard({ enabled: false, tournaments: null })
    expect(wrapper.find('[data-testid="tournaments-coming-soon"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Coming Soon')
    expect(wrapper.findAll('button')).toHaveLength(0)
    expect(wrapper.text()).not.toContain('View All')
  })
})
