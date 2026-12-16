import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppCardSkeleton from './AppCardSkeleton.vue'

const mountSkeleton = (props = {}) =>
  mount(AppCardSkeleton, { props, global: { plugins: [PrimeVue] } })

describe('AppCardSkeleton.vue', () => {
  it('announces loading and matches the card geometry', () => {
    const wrapper = mountSkeleton()
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.attributes('aria-live')).toBe('polite')
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'rounded-shr-12',
        'p-shr-md',
        'border',
        'shadow-shr-subtle',
        'h-full',
      ]),
    )
  })

  it('shows an avatar and two meta placeholders and no footer by default', () => {
    const wrapper = mountSkeleton()
    expect(wrapper.find('[data-testid="app-card-skeleton-avatar"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-testid="app-card-skeleton-meta"]')).toHaveLength(2)
    expect(wrapper.find('[data-testid="app-card-skeleton-footer"]').exists()).toBe(false)
  })

  it('follows the hasAvatar, metaCount and hasFooter options', () => {
    const wrapper = mountSkeleton({ hasAvatar: false, metaCount: 3, hasFooter: true })
    expect(wrapper.find('[data-testid="app-card-skeleton-avatar"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-testid="app-card-skeleton-meta"]')).toHaveLength(3)
    expect(wrapper.find('[data-testid="app-card-skeleton-footer"]').exists()).toBe(true)

    expect(mountSkeleton({ metaCount: 0 }).find('.border-t').exists()).toBe(false)
  })
})
