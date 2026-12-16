import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppCardGrid from './AppCardGrid.vue'
import AppCard from './AppCard.vue'

const titles = ['One', 'Two', 'Three']

const mountGrid = (props = {}) =>
  mount(AppCardGrid, {
    props,
    slots: { default: () => titles.map((title) => h(AppCard, { key: title, title })) },
    global: { plugins: [PrimeVue] },
  })

describe('AppCardGrid.vue', () => {
  it('is a list with one list item per card, equal-height rows and token spacing', () => {
    const wrapper = mountGrid()
    expect(wrapper.attributes('role')).toBe('list')
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['grid', 'auto-rows-fr', 'gap-shr-md']),
    )
    const items = wrapper.findAll('[role="listitem"]')
    expect(items).toHaveLength(3)
    expect(items.map((item) => item.find('h3').text())).toEqual(titles)
  })

  it.each([
    [2, ['grid-cols-1', 'sm:grid-cols-2'], ['lg:grid-cols-3', '2xl:grid-cols-4']],
    [3, ['grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3'], ['2xl:grid-cols-4']],
    [4, ['grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3', '2xl:grid-cols-4'], []],
  ])('uses the right columns for maxColumns %i', (maxColumns, present, absent) => {
    const classes = mountGrid({ maxColumns }).classes()
    expect(classes).toEqual(expect.arrayContaining(present))
    absent.forEach((cls) => expect(classes).not.toContain(cls))
  })

  it('defaults to 3 columns', () => {
    expect(mountGrid().classes()).toContain('lg:grid-cols-3')
  })

  it('renders skeletons instead of cards while loading', () => {
    const wrapper = mountGrid({ loading: true })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.findAll('[data-testid="app-card-skeleton"]')).toHaveLength(3)
    expect(wrapper.find('article').exists()).toBe(false)

    const custom = mountGrid({
      loading: true,
      skeletonCount: 2,
      skeletonHasAvatar: false,
      skeletonHasFooter: true,
    })
    expect(custom.findAll('[data-testid="app-card-skeleton"]')).toHaveLength(2)
    expect(custom.find('[data-testid="app-card-skeleton-avatar"]').exists()).toBe(false)
    expect(custom.findAll('[data-testid="app-card-skeleton-footer"]')).toHaveLength(2)
  })

  it('renders an empty list when there are no cards', () => {
    const wrapper = mount(AppCardGrid, { global: { plugins: [PrimeVue] } })
    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(0)
  })
})
