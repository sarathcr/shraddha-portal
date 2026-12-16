import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ActionMenu from './ActionMenu.vue'

const toggle = vi.fn()
const mountMenu = (items: Array<{ label: string }>) =>
  mount(ActionMenu, {
    props: { items, title: 'Actions for Nisha Rao' },
    global: {
      plugins: [PrimeVue],
      stubs: {
        AppMenu: { name: 'AppMenu', props: ['model'], methods: { toggle }, template: '<div />' },
      },
    },
  })

describe('ActionMenu', () => {
  it('passes the actions to the menu as given, without dividers', () => {
    const items = [{ label: 'Edit' }, { label: 'History' }, { label: 'Delete' }]
    const wrapper = mountMenu(items)
    expect(wrapper.findComponent({ name: 'AppMenu' }).props('model')).toEqual(items)
  })

  it('renders nothing when there are no actions', () => {
    expect(mountMenu([]).find('button').exists()).toBe(false)
  })

  it('opens the menu from the labelled trigger button', async () => {
    const wrapper = mountMenu([{ label: 'Edit' }])
    const trigger = wrapper.get('button[aria-label="Actions for Nisha Rao"]')
    await trigger.trigger('click')
    expect(toggle).toHaveBeenCalledOnce()
  })
})
