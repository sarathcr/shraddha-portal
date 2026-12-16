import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ActionButton from './ActionButton.vue'

describe('ActionButton.vue', () => {
  it('renders icon and title correctly', () => {
    const wrapper = mount(ActionButton, {
      props: {
        icon: 'pi pi-pencil',
        title: 'Edit Item',
      },
    })

    expect(wrapper.attributes('title')).toBe('Edit Item')
    expect(wrapper.find('i').classes()).toContain('pi-pencil')
    expect(wrapper.classes()).toContain('text-neutral-text-muted')
  })

  it('handles click events', async () => {
    const wrapper = mount(ActionButton, {
      props: {
        icon: 'pi pi-trash',
      },
    })

    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('renders danger variant styling', () => {
    const wrapper = mount(ActionButton, {
      props: {
        icon: 'pi pi-trash',
        variant: 'danger',
      },
    })

    expect(wrapper.classes()).toContain('hover:text-semantic-error')
  })

  it('renders success variant styling', () => {
    const wrapper = mount(ActionButton, {
      props: {
        icon: 'pi pi-check',
        variant: 'success',
      },
    })

    expect(wrapper.classes()).toContain('hover:text-semantic-success')
  })

  it('renders info variant styling', () => {
    const wrapper = mount(ActionButton, {
      props: {
        icon: 'pi pi-info',
        variant: 'info',
      },
    })

    expect(wrapper.classes()).toContain('hover:text-brand-primary')
  })

  it('respects disabled state', () => {
    const wrapper = mount(ActionButton, {
      props: {
        icon: 'pi pi-pencil',
        disabled: true,
      },
    })

    expect(wrapper.attributes('disabled')).toBeDefined()
  })
})
