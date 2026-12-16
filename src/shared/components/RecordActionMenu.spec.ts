import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ActionMenu from './ActionMenu.vue'
import RecordActionMenu from './RecordActionMenu.vue'

const allPermissions = { canView: true, canUpdate: true, canViewHistory: true, canDelete: true }

const mountMenu = (props: Record<string, unknown> = {}) =>
  mount(RecordActionMenu, {
    props: { title: 'Actions for Nisha Rao', ...props },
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

describe('RecordActionMenu', () => {
  it('lists the permitted actions in the standard order', () => {
    expect(labels(mountMenu(allPermissions))).toEqual(['View', 'Edit', 'History', 'Delete'])
  })

  it('only shows the actions the user is allowed to use', () => {
    expect(labels(mountMenu({ canUpdate: true, canDelete: true }))).toEqual(['Edit', 'Delete'])
  })

  it('shows Edit and Delete disabled, with the reason, when a disabled reason is given', () => {
    const reason = 'Super Admin users cannot be edited or deleted'
    const wrapper = mountMenu({
      ...allPermissions,
      editDisabledReason: reason,
      deleteDisabledReason: reason,
    })
    const model = wrapper.findComponent(ActionMenu).props('items') as Array<{
      label: string
      disabled?: boolean
      title?: string
    }>
    const byLabel = Object.fromEntries(model.map((item) => [item.label, item]))
    expect(byLabel.Edit).toMatchObject({ disabled: true, title: reason })
    expect(byLabel.Delete).toMatchObject({ disabled: true, title: reason })
    expect(byLabel.View.disabled).toBeFalsy()
  })

  it('renders nothing when no action is permitted', () => {
    expect(mountMenu().find('button').exists()).toBe(false)
  })

  it('emits the matching event for each action', async () => {
    const wrapper = mountMenu(allPermissions)
    for (const item of wrapper.findAll('.item')) await item.trigger('click')
    for (const event of ['view', 'edit', 'history', 'delete'])
      expect(wrapper.emitted(event)).toHaveLength(1)
  })

  it('names the trigger button with the given title', () => {
    const wrapper = mountMenu(allPermissions)
    expect(wrapper.find('button[title="Actions for Nisha Rao"]').exists()).toBe(true)
  })

  it('lists extra items before the standard actions', async () => {
    let added = 0
    const wrapper = mountMenu({
      ...allPermissions,
      extraItems: [{ label: 'Add Sub-module', icon: 'pi pi-plus', command: () => (added += 1) }],
    })
    expect(labels(wrapper)).toEqual(['Add Sub-module', 'View', 'Edit', 'History', 'Delete'])
    await wrapper.findAll('.item')[0]!.trigger('click')
    expect(added).toBe(1)
  })

  it('shows the menu when only extra items are given', () => {
    const wrapper = mountMenu({ extraItems: [{ label: 'Add Sub-module' }] })
    expect(labels(wrapper)).toEqual(['Add Sub-module'])
  })
})
