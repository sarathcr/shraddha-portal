import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import DashboardWidget from './DashboardWidget.vue'

const mountWidget = (props: Record<string, unknown>) =>
  mount(DashboardWidget, {
    props: { title: 'Recent Events', status: 'ready', ...props },
    slots: { default: '<p>content</p>' },
    global: { plugins: [PrimeVue] },
  })

describe('DashboardWidget', () => {
  it('shows a skeleton while loading', () => {
    const wrapper = mountWidget({ status: 'loading' })
    expect(wrapper.find('[data-testid="widget-loading"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('content')
  })

  it('shows the error with Retry and emits retry', async () => {
    const wrapper = mountWidget({ status: 'error', error: 'Boom' })
    expect(wrapper.text()).toContain('Boom')
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('shows the empty message', () => {
    const wrapper = mountWidget({ status: 'empty', emptyTitle: 'No events registered yet' })
    expect(wrapper.text()).toContain('No events registered yet')
  })

  it('renders the content when ready', () => {
    const wrapper = mountWidget({ status: 'ready' })
    expect(wrapper.text()).toContain('content')
  })
})
