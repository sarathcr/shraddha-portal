import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DashboardHero from './DashboardHero.vue'

describe('DashboardHero', () => {
  it('renders the welcome message and no Live badge', () => {
    const wrapper = mount(DashboardHero)
    expect(wrapper.text()).toContain('A Better Way to Stay Connected.')
    expect(wrapper.text()).toContain(
      'Discover events, connect with members, track finances, and stay informed.',
    )
    expect(wrapper.text()).not.toContain('Live')
  })

  it('renders no quick action buttons', () => {
    expect(mount(DashboardHero).findAll('button')).toHaveLength(0)
  })
})
