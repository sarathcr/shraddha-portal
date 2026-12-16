import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AppLoader from '@/shared/components/AppLoader.vue'

const mountLoader = (props: Record<string, unknown> = {}) =>
  mount(AppLoader, { props, global: { stubs: { transition: false } } })

describe('AppLoader', () => {
  it('renders the title and icon as a live status region', () => {
    const wrapper = mountLoader({ title: 'Signing you in', icon: 'pi pi-sign-in' })

    const root = wrapper.get('[data-testid="app-loader"]')
    expect(root.attributes('role')).toBe('status')
    expect(root.attributes('aria-label')).toBe('Signing you in')
    expect(wrapper.get('[data-testid="app-loader-title"]').text()).toBe('Signing you in')
    expect(wrapper.find('i.pi-sign-in').exists()).toBe(true)
  })

  it('renders nothing when not visible', () => {
    const wrapper = mountLoader({ visible: false })
    expect(wrapper.find('[data-testid="app-loader"]').exists()).toBe(false)
  })

  it('uses sensible defaults', () => {
    const wrapper = mountLoader()
    expect(wrapper.get('[data-testid="app-loader-title"]').text()).toBe('Loading')
    expect(wrapper.find('i.pi-sync').exists()).toBe(true)
  })

  it('fills the bar once over progressDuration, otherwise loops', () => {
    const determinate = mountLoader({ progressDuration: 1400 })
    const bar = determinate.get('.app-loader__bar--fill')
    expect(bar.attributes('style')).toContain('animation-duration: 1400ms')

    expect(mountLoader().find('.app-loader__bar--loop').exists()).toBe(true)
  })

  it('hides the progress bar when showProgress is false', () => {
    const wrapper = mountLoader({ showProgress: false })
    expect(wrapper.find('.app-loader__bar--loop').exists()).toBe(false)
    expect(wrapper.find('.app-loader__bar--fill').exists()).toBe(false)
  })

  it('covers the viewport by default, or only its container', () => {
    expect(mountLoader().get('[data-testid="app-loader"]').classes()).toContain('fixed')
    expect(
      mountLoader({ fullscreen: false }).get('[data-testid="app-loader"]').classes(),
    ).toContain('absolute')
  })
})
