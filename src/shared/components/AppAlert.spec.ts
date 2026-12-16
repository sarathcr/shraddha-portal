import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AppAlert, { type AlertTone } from './AppAlert.vue'

describe('AppAlert.vue', () => {
  it('defaults to the info tone, announced politely', () => {
    const wrapper = mount(AppAlert, { props: { message: 'Saved for later' } })
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['app-alert--info', 'bg-brand-primary-light']),
    )
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.get('[data-testid="app-alert-icon"]').classes()).toContain('pi-info-circle')
    expect(wrapper.get('[data-testid="app-alert-message"]').text()).toBe('Saved for later')
  })

  it.each([
    ['info', 'bg-brand-primary-light', 'text-brand-primary', 'pi-info-circle', 'status'],
    ['success', 'bg-semantic-success-light', 'text-semantic-success', 'pi-check-circle', 'status'],
    [
      'warning',
      'bg-semantic-warning-light',
      'text-semantic-warning',
      'pi-exclamation-triangle',
      'alert',
    ],
    ['error', 'bg-semantic-error-light', 'text-semantic-error', 'pi-exclamation-circle', 'alert'],
  ])(
    'gives the %s tone its own token colours, icon, and role',
    (tone, surface, accent, icon, role) => {
      const wrapper = mount(AppAlert, {
        props: { tone: tone as AlertTone, title: 'Heads up', message: 'Body' },
      })
      expect(wrapper.classes()).toContain(surface)
      expect(wrapper.attributes('role')).toBe(role)
      const iconEl = wrapper.get('[data-testid="app-alert-icon"]')
      expect(iconEl.classes()).toEqual(expect.arrayContaining([icon, accent]))
      expect(wrapper.get('[data-testid="app-alert-title"]').classes()).toContain(accent)
      expect(wrapper.get('[data-testid="app-alert-message"]').classes()).toContain(
        'text-neutral-text',
      )
    },
  )

  it('colours the message with the tone when there is no title', () => {
    const wrapper = mount(AppAlert, { props: { tone: 'error', message: 'Failed' } })
    expect(wrapper.find('[data-testid="app-alert-title"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="app-alert-message"]').classes()).toContain(
      'text-semantic-error',
    )
  })

  it('renders slot content, an actions slot, and a custom icon', () => {
    const wrapper = mount(AppAlert, {
      props: { tone: 'warning', icon: 'pi pi-flag' },
      slots: { default: '<strong>Rich</strong> body', actions: '<button>Retry</button>' },
    })
    expect(wrapper.get('[data-testid="app-alert-message"] strong').text()).toBe('Rich')
    expect(wrapper.get('button').text()).toBe('Retry')
    expect(wrapper.get('[data-testid="app-alert-icon"]').classes()).toContain('pi-flag')
  })

  it('omits the message block when there is nothing to show', () => {
    const wrapper = mount(AppAlert, { props: { title: 'Only a title' } })
    expect(wrapper.find('[data-testid="app-alert-message"]').exists()).toBe(false)
  })
})
