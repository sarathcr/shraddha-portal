import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ChartSkeleton from './ChartSkeleton.vue'
import CardSkeleton from './CardSkeleton.vue'
import PermissionModuleCardSkeleton from './PermissionModuleCardSkeleton.vue'
import RoleAccordionSkeleton from './RoleAccordionSkeleton.vue'
import DetailViewSkeleton from './DetailViewSkeleton.vue'

describe('Shared Skeleton Components', () => {
  it('renders ChartSkeleton with default and custom height', () => {
    const wrapper = mount(ChartSkeleton, {
      global: {
        stubs: { AppSkeleton: true },
      },
    })
    expect(wrapper.classes()).toContain('chart-skeleton')

    const customWrapper = mount(ChartSkeleton, {
      props: { height: '320px' },
      global: {
        stubs: { AppSkeleton: true },
      },
    })
    expect(customWrapper.attributes('style')).toContain('height: 320px')
  })

  it('renders CardSkeleton with header and footer slots', () => {
    const wrapper = mount(CardSkeleton, {
      props: {
        hasHeader: true,
        hasFooter: true,
        lines: 4,
      },
      global: {
        stubs: { AppSkeleton: true, AppCard: true },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders PermissionModuleCardSkeleton correctly', () => {
    const wrapper = mount(PermissionModuleCardSkeleton, {
      global: {
        stubs: { AppSkeleton: true },
      },
    })
    expect(wrapper.find('section').exists()).toBe(true)
  })

  it('renders RoleAccordionSkeleton with custom count', () => {
    const wrapper = mount(RoleAccordionSkeleton, {
      props: { count: 5 },
      global: {
        stubs: { AppSkeleton: true },
      },
    })
    expect(wrapper.findAll('.flex.items-center.justify-between')).toHaveLength(5)
  })

  it('renders DetailViewSkeleton correctly', () => {
    const wrapper = mount(DetailViewSkeleton, {
      global: {
        stubs: { AppSkeleton: true },
      },
    })
    expect(wrapper.classes()).toContain('detail-view-skeleton')
  })
})
