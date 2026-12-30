import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ComingSoonView from './ComingSoonView.vue'

vi.mock('vue-router', () => ({ useRouter: () => undefined }))

describe('ComingSoonView', () => {
  it('shows the page title with the common rocket and message, and no actions', () => {
    const wrapper = mount(ComingSoonView, { props: { title: 'Birthday' } })
    expect(wrapper.get('h1').text()).toBe('Birthday')
    expect(wrapper.get('h2').text()).toBe('Ready for Takeoff')
    expect(wrapper.text()).toContain('will launch soon')
    expect(wrapper.find('[data-testid="coming-soon-rocket"]').exists()).toBe(true)
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
