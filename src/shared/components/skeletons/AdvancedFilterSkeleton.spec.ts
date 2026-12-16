import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AdvancedFilterSkeleton from './AdvancedFilterSkeleton.vue'

const mountSkeleton = (props: Record<string, unknown> = {}) =>
  mount(AdvancedFilterSkeleton, { props, global: { plugins: [PrimeVue] } })

const rowCount = (wrapper: ReturnType<typeof mountSkeleton>) =>
  wrapper.findAll('[data-testid="advanced-filter-skeleton-row"]').length

describe('AdvancedFilterSkeleton', () => {
  it('renders four rows and a footer by default', () => {
    const wrapper = mountSkeleton()
    expect(rowCount(wrapper)).toBe(4)
    expect(wrapper.find('[data-testid="advanced-filter-skeleton-footer"]').exists()).toBe(true)
  })

  it('renders the requested number of rows', () => {
    expect(rowCount(mountSkeleton({ rows: 6 }))).toBe(6)
  })

  it('hides the footer placeholder when asked', () => {
    const wrapper = mountSkeleton({ footer: false })
    expect(wrapper.find('[data-testid="advanced-filter-skeleton-footer"]').exists()).toBe(false)
  })

  it('announces the loading state', () => {
    const root = mountSkeleton().get('[data-testid="advanced-filter-skeleton"]')
    expect(root.attributes('aria-busy')).toBe('true')
    expect(root.attributes('aria-live')).toBe('polite')
  })
})
