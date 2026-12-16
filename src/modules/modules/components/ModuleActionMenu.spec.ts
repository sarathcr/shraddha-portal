import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ModuleActionMenu from './ModuleActionMenu.vue'

const baseProps = {
  moduleName: 'Settings',
  isActive: true,
  hasInactiveAncestor: false,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}

const mountMenu = (props: Partial<typeof baseProps> = {}) =>
  mount(ModuleActionMenu, {
    props: { ...baseProps, ...props },
    global: {
      plugins: [PrimeVue],
      stubs: {
        AppMenu: {
          props: ['model'],
          template:
            '<div><button v-for="item in model" :key="item.label" class="item" @click="item.command()">{{ item.label }}</button></div>',
        },
      },
    },
  })

const labels = (wrapper: ReturnType<typeof mountMenu>): string[] =>
  wrapper.findAll('.item').map((item) => item.text())

describe('ModuleActionMenu', () => {
  it('lists Add Sub-module, Edit, History and Delete in order with full permissions', () => {
    expect(labels(mountMenu())).toEqual(['Add Sub-module', 'Edit', 'History', 'Delete'])
  })

  it('lists only History without create, update or delete permission', () => {
    expect(labels(mountMenu({ canCreate: false, canUpdate: false, canDelete: false }))).toEqual([
      'History',
    ])
  })

  it('hides Add Sub-module for an inactive module', () => {
    expect(labels(mountMenu({ isActive: false }))).toEqual(['Edit', 'History', 'Delete'])
  })

  it('hides Add Sub-module when an ancestor is inactive', () => {
    expect(labels(mountMenu({ hasInactiveAncestor: true }))).toEqual(['Edit', 'History', 'Delete'])
  })

  it('names the trigger after the module', () => {
    expect(mountMenu().find('button[title="Actions for Settings"]').exists()).toBe(true)
  })

  it('emits the matching event for each item', async () => {
    const wrapper = mountMenu()
    for (const item of wrapper.findAll('.item')) await item.trigger('click')
    for (const event of ['add-submodule', 'edit', 'history', 'delete'])
      expect(wrapper.emitted(event)).toHaveLength(1)
  })
})
