import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import type { FlattenedModuleNode } from '../composables/useModules'
import SubModuleRow from './SubModuleRow.vue'

const makeItem = (overrides: Partial<FlattenedModuleNode> = {}, isActive = true) =>
  ({
    node: {
      id: '2',
      module: 'Access',
      parentModuleId: 1,
      parentModuleName: 'Settings',
      isActive,
      subModules: [],
    },
    depth: 1,
    descendantCount: 1,
    hasInactiveAncestor: false,
    isLastChild: false,
    ancestorHasNextSibling: [],
    ...overrides,
  }) as FlattenedModuleNode

const ToggleStub = {
  props: ['modelValue', 'disabled'],
  emits: ['update:modelValue'],
  template:
    '<button data-testid="switch" :data-on="String(modelValue)" :disabled="disabled" @click="$emit(\'update:modelValue\', !modelValue)" />',
}

const MenuStub = {
  props: ['moduleName', 'isActive', 'hasInactiveAncestor', 'canCreate'],
  emits: ['add-submodule', 'edit', 'history', 'delete'],
  template: `<div data-testid="menu">
    <button v-for="e in ['add-submodule','edit','history','delete']" :key="e" :data-action="e" @click="$emit(e)" />
  </div>`,
}

const mountRow = (item = makeItem(), props: Record<string, boolean> = {}) =>
  mount(SubModuleRow, {
    props: { item, canCreate: true, canUpdate: true, canDelete: true, ...props },
    global: {
      stubs: {
        AppToggleSwitch: ToggleStub,
        ModuleActionMenu: MenuStub,
        AppBadge: { props: ['value'], template: '<span class="badge">{{ value }}</span>' },
      },
    },
  })

describe('SubModuleRow', () => {
  it('shows the name, descendant count and status badge without a type badge', () => {
    const wrapper = mountRow()
    expect(wrapper.text()).toContain('Access')
    expect(wrapper.text()).toContain('1 sub-module')
    expect(wrapper.find('.badge').text()).toBe('Active')
    expect(wrapper.text()).not.toContain('Sub-module ')
  })

  it('hides the descendant count for a leaf', () => {
    expect(mountRow(makeItem({ descendantCount: 0 })).text()).not.toContain('sub-module')
  })

  it('draws a middle-child connector with no guides on the first level', () => {
    const wrapper = mountRow()
    expect(wrapper.findAll('[data-testid="tree-guide"]')).toHaveLength(0)
    expect(wrapper.get('[data-testid="tree-elbow"]').attributes('data-last')).toBe('false')
  })

  it('draws a last-child connector and continuing ancestor guides', () => {
    const wrapper = mountRow(
      makeItem({ depth: 3, isLastChild: true, ancestorHasNextSibling: [true, false] }),
    )
    const guides = wrapper.findAll('[data-testid="tree-guide"]')
    expect(guides.map((g) => g.attributes('data-continues'))).toEqual(['true', 'false'])
    expect(guides[0]!.find('span').exists()).toBe(true)
    expect(guides[1]!.find('span').exists()).toBe(false)
    expect(wrapper.get('[data-testid="tree-elbow"]').attributes('data-last')).toBe('true')
  })

  it('stops adding guide columns after level 3', () => {
    const wrapper = mountRow(
      makeItem({ depth: 5, ancestorHasNextSibling: [true, false, false, true] }),
    )
    expect(wrapper.findAll('[data-testid="tree-guide"]')).toHaveLength(2)
  })

  it('hides connectors and markers from assistive technology', () => {
    const wrapper = mountRow(makeItem({ ancestorHasNextSibling: [true] }))
    for (const id of ['tree-guide', 'tree-elbow', 'tree-marker-parent'])
      expect(wrapper.get(`[data-testid="${id}"]`).attributes('aria-hidden')).toBe('true')
  })

  it('shows a parent marker for a sub-module with children and a leaf marker otherwise', () => {
    expect(mountRow().find('[data-testid="tree-marker-parent"]').exists()).toBe(true)
    const leaf = mountRow(makeItem({ descendantCount: 0 }))
    expect(leaf.find('[data-testid="tree-marker-leaf"]').exists()).toBe(true)
    expect(leaf.find('[data-testid="tree-marker-parent"]').exists()).toBe(false)
  })

  it('mutes the name of an inactive sub-module and of one under an inactive ancestor', () => {
    const name = (w: ReturnType<typeof mountRow>) => w.get('[data-testid="sub-module-name"]')
    expect(name(mountRow()).classes()).toContain('text-neutral-text')
    expect(name(mountRow(makeItem({}, false))).classes()).toContain('text-neutral-text-muted')
    expect(name(mountRow(makeItem({ hasInactiveAncestor: true }))).classes()).toContain(
      'text-neutral-text-muted',
    )
  })

  it('draws the divider on the content area only when asked', () => {
    const hasDivider = (w: ReturnType<typeof mountRow>) =>
      w.get('[data-testid="sub-module-content"]').classes().includes('border-t')
    expect(hasDivider(mountRow())).toBe(false)
    const wrapper = mountRow(makeItem({ ancestorHasNextSibling: [true] }), { showDivider: true })
    expect(hasDivider(wrapper)).toBe(true)
    expect(wrapper.get('[data-testid="sub-module-content"]').classes()).toContain(
      'border-neutral-divider',
    )
    for (const id of ['tree-guide', 'tree-elbow'])
      expect(wrapper.get(`[data-testid="${id}"]`).classes()).not.toContain('border-t')
    expect(wrapper.classes()).not.toContain('rounded-lg')
  })

  it('re-emits every menu action', async () => {
    const wrapper = mountRow()
    for (const action of ['add-submodule', 'edit', 'history', 'delete']) {
      await wrapper.get(`[data-action="${action}"]`).trigger('click')
      expect(wrapper.emitted(action)).toHaveLength(1)
    }
  })

  it('emits toggle-status with the new value', async () => {
    const wrapper = mountRow()
    await wrapper.get('[data-testid="switch"]').trigger('click')
    expect(wrapper.emitted('toggle-status')).toEqual([[false]])
  })

  it('disables the switch for an inactive module under an inactive ancestor', () => {
    const wrapper = mountRow(makeItem({ hasInactiveAncestor: true }, false))
    expect(wrapper.get('[data-testid="switch"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.badge').text()).toBe('Inactive')
  })

  it('keeps the switch enabled for an active module under an inactive ancestor', () => {
    const wrapper = mountRow(makeItem({ hasInactiveAncestor: true }, true))
    expect(wrapper.get('[data-testid="switch"]').attributes('disabled')).toBeUndefined()
  })

  it('hides the switch without update permission but keeps its slot and the badge', () => {
    const wrapper = mountRow(makeItem(), { canUpdate: false })
    expect(wrapper.find('[data-testid="switch"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="switch-slot"]').exists()).toBe(true)
    expect(wrapper.find('.badge').text()).toBe('Active')
  })

  it('reverts the switch to the saved status when the update does not land', async () => {
    const wrapper = mountRow()
    const toggle = wrapper.get('[data-testid="switch"]')
    await toggle.trigger('click')
    await nextTick()
    expect(toggle.attributes('data-on')).toBe('true')
  })

  it('follows the saved status once it changes', async () => {
    const wrapper = mountRow()
    await wrapper.setProps({ item: makeItem({}, false) })
    expect(wrapper.get('[data-testid="switch"]').attributes('data-on')).toBe('false')
    expect(wrapper.find('.badge').text()).toBe('Inactive')
  })
})
