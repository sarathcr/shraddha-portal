import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { ModuleTreeNode } from '@/core/permissions/types/module.types'
import ModuleAccordionItem from './ModuleAccordionItem.vue'

const node = (
  id: string,
  module: string,
  subModules: ModuleTreeNode[] = [],
  isActive = true,
): ModuleTreeNode => ({ id, module, parentModuleId: null, isActive, subModules })

const settings = node('1', 'Settings', [
  node('2', 'Access', [node('3', 'Audit')]),
  node('4', 'Modules'),
])
const dashboard = node('5', 'Dashboard')

const MenuStub = {
  props: ['moduleName'],
  emits: ['add-submodule', 'edit', 'history', 'delete'],
  template: `<div class="menu" :data-module="moduleName">
    <button v-for="e in ['add-submodule','edit','history','delete']" :key="e" :data-action="e" @click.stop="$emit(e)" />
  </div>`,
}

const mountItem = (props: Record<string, unknown> = {}) =>
  mount(ModuleAccordionItem, {
    props: {
      node: settings,
      isExpanded: true,
      canCreate: true,
      canUpdate: true,
      canDelete: true,
      ...props,
    },
    global: {
      stubs: {
        ModuleActionMenu: MenuStub,
        AppToggleSwitch: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: '<button class="switch" @click="$emit(\'update:modelValue\', !modelValue)" />',
        },
        AppButton: {
          props: ['label'],
          emits: ['click'],
          template: '<button class="app-button" @click="$emit(\'click\')">{{ label }}</button>',
        },
      },
    },
  })

const toggleButton = (wrapper: ReturnType<typeof mountItem>) => wrapper.get('button[aria-controls]')

describe('ModuleAccordionItem', () => {
  it('shows the module name, sub-module count and status badge in the header', () => {
    const wrapper = mountItem({ isExpanded: false })
    expect(wrapper.text()).toContain('Settings')
    expect(wrapper.text()).toContain('3 sub-modules')
    expect(wrapper.text()).toContain('Active')
    expect(wrapper.text()).not.toContain('Access')
  })

  it('omits the count for a root without sub-modules', () => {
    expect(mountItem({ node: dashboard, isExpanded: false }).text()).not.toContain('sub-module')
  })

  it('exposes an accessible toggle that points at the panel', () => {
    const collapsed = mountItem({ isExpanded: false })
    const button = toggleButton(collapsed)
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(button.attributes('aria-label')).toBe('Show sub-modules for Settings')
    expect(button.attributes('aria-controls')).toBe('module-sub-modules-1')

    const expanded = mountItem()
    expect(toggleButton(expanded).attributes('aria-label')).toBe('Hide sub-modules for Settings')
    expect(expanded.find('#module-sub-modules-1').exists()).toBe(true)
  })

  it('emits toggle-expand from the header', async () => {
    const wrapper = mountItem({ isExpanded: false })
    await toggleButton(wrapper).trigger('click')
    expect(wrapper.emitted('toggle-expand')).toHaveLength(1)
  })

  it('does not toggle when the header switch or menu is used', async () => {
    const wrapper = mountItem({ isExpanded: false })
    await wrapper.get('.switch').trigger('click')
    await wrapper.get('[data-module="Settings"] [data-action="edit"]').trigger('click')
    expect(wrapper.emitted('toggle-expand')).toBeUndefined()
    expect(wrapper.emitted('toggle-status')).toEqual([[settings, false]])
    expect(wrapper.emitted('edit')).toEqual([[settings]])
  })

  it('lists descendants in hierarchy order with increasing depth', () => {
    const rows = mountItem().findAll('[data-testid^="sub-module-row-"]')
    expect(rows.map((r) => r.attributes('data-testid'))).toEqual([
      'sub-module-row-2',
      'sub-module-row-3',
      'sub-module-row-4',
    ])
    expect(rows.map((r) => r.attributes('data-depth'))).toEqual(['1', '2', '1'])
  })

  it('separates every row except the first with a divider', () => {
    const dividers = mountItem()
      .findAll('[data-testid="sub-module-content"]')
      .map((c) => c.classes().includes('border-t'))
    expect(dividers).toEqual([false, true, true])
  })

  it('forwards sub-module actions with the sub-module node', async () => {
    const wrapper = mountItem()
    const audit = settings.subModules[0]!.subModules[0]!
    await wrapper.get('[data-module="Audit"] [data-action="add-submodule"]').trigger('click')
    await wrapper.get('[data-module="Audit"] [data-action="history"]').trigger('click')
    await wrapper.get('[data-module="Audit"] [data-action="delete"]').trigger('click')
    expect(wrapper.emitted('add-submodule')).toEqual([[audit]])
    expect(wrapper.emitted('history')).toEqual([[audit]])
    expect(wrapper.emitted('delete')).toEqual([[audit]])
  })

  it('shows the empty state with Add Sub-module when the user can create', async () => {
    const wrapper = mountItem({ node: dashboard })
    expect(wrapper.get('[data-testid="module-empty-panel"]').text()).toContain(
      'No sub-modules have been added to Dashboard yet.',
    )
    await wrapper.get('.app-button').trigger('click')
    expect(wrapper.emitted('add-submodule')).toEqual([[dashboard]])
  })

  it('shows the empty state without Add Sub-module when the user cannot create', () => {
    const wrapper = mountItem({ node: dashboard, canCreate: false })
    expect(wrapper.find('[data-testid="module-empty-panel"]').exists()).toBe(true)
    expect(wrapper.find('.app-button').exists()).toBe(false)
  })

  it('hides Add Sub-module in the empty state of an inactive root', () => {
    const wrapper = mountItem({ node: node('9', 'Archive', [], false) })
    expect(wrapper.find('.app-button').exists()).toBe(false)
    expect(wrapper.text()).toContain('Inactive')
  })
})
