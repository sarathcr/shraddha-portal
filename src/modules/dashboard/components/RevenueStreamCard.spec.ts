import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RevenueStreamCard from './RevenueStreamCard.vue'
import { useRevenueChart } from '../composables/useRevenueChart'
import { ref } from 'vue'

const trend = {
  months: [
    { month: '2026-01', contributions: 50000, sponsorships: 10000, eventExpenses: 4000 },
    { month: '2026-02', contributions: 60000, sponsorships: 0, eventExpenses: 0 },
  ],
}

describe('useRevenueChart', () => {
  it('builds datasets equal to the trend values with real month labels', () => {
    const { chartData, total } = useRevenueChart(ref(trend))
    expect(chartData.value!.labels).toEqual(['Jan 2026', 'Feb 2026'])
    expect(chartData.value!.datasets.map((d) => d.data)).toEqual([
      [50000, 60000],
      [10000, 0],
      [4000, 0],
    ])
    expect(total.value).toBe(124000)
  })

  it('formats tooltips and ticks in INR and has no data without a trend', () => {
    const { chartData, chartOptions } = useRevenueChart(ref(null))
    expect(chartData.value).toBeNull()
    const label = chartOptions.value.plugins!.tooltip!.callbacks!.label as (c: unknown) => string
    expect(label({ dataset: { label: 'Contributions' }, parsed: { y: 124000 } })).toBe(
      'Contributions: ₹ 1.24 L',
    )
  })
})

describe('RevenueStreamCard', () => {
  it('shows the total and an accessible summary', () => {
    const wrapper = mount(RevenueStreamCard, {
      props: { trend },
      global: { plugins: [PrimeVue], stubs: { Chart: { template: '<div class="chart-stub" />' } } },
    })
    expect(wrapper.text()).toContain('Financial Stream')
    expect(wrapper.text()).toContain('Total: ₹ 1.24 L')
    const summary = wrapper.find('[data-testid="chart-summary"]').text()
    expect(summary).toContain('Jan 2026 to Feb 2026')
    expect(summary).toContain('Contributions ₹ 1.1 L')
    expect(wrapper.find('.chart-stub').attributes('aria-label')).toBe(summary)
  })

  it('shows the empty state for an empty trend', () => {
    const wrapper = mount(RevenueStreamCard, {
      props: { trend: { months: [] }, status: 'empty' },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapper.text()).toContain('No financial activity yet')
  })
})
