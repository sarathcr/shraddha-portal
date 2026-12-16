import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PermissionEmptyState from './PermissionEmptyState.vue'

describe('PermissionEmptyState', () => {
  it('renders the concise permission denied message with a lock icon', () => {
    const wrapper = mount(PermissionEmptyState)

    expect(wrapper.text()).toContain('Permission denied')
    expect(wrapper.text()).not.toContain('Contact your administrator.')
    expect(wrapper.find('.pi-lock').exists()).toBe(true)
  })
})
