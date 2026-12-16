import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { ModuleTreeNode } from '@/core/permissions/types/module.types'
import ModuleManagementView from './ModuleManagementView.vue'

const node = (
  id: string,
  module: string,
  parentModuleId: number | null,
  subModules: ModuleTreeNode[] = [],
): ModuleTreeNode => ({ id, module, parentModuleId, isActive: true, subModules })

const hoisted = vi.hoisted(() => ({
  tree: { value: [] as ModuleTreeNode[] },
  isLoading: { value: false },
  canCreate: { value: true },
  canUpdate: { value: true },
  canDelete: { value: true },
  loadModules: vi.fn(),
  createModule: vi.fn(),
  updateModule: vi.fn(),
  toggleModuleStatus: vi.fn(),
  deleteModule: vi.fn(),
  loadHistory: vi.fn(),
}))

vi.mock('@/shared/composables/useModulePermissions', async () => {
  const { ref: vueRef } = await import('vue')
  return {
    useModulePermissions: () => ({
      canCreate: vueRef(hoisted.canCreate.value),
      canUpdate: vueRef(hoisted.canUpdate.value),
      canDelete: vueRef(hoisted.canDelete.value),
      canRead: vueRef(true),
      hasAnyAccess: vueRef(true),
      canApproveReject: vueRef(false),
    }),
  }
})

vi.mock('@/shared/composables/useHistory', async () => {
  const { ref: vueRef } = await import('vue')
  return {
    useHistory: () => ({
      historyDrawerVisible: vueRef(false),
      historyData: vueRef([]),
      loading: vueRef(false),
      error: vueRef(null),
      historySubject: vueRef(null),
      loadHistory: hoisted.loadHistory,
    }),
  }
})

vi.mock('../composables/useModules', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../composables/useModules')>()
  const { ref: vueRef } = await import('vue')
  return {
    ...actual,
    useModules: () => ({
      moduleTree: vueRef(hoisted.tree.value),
      isLoading: vueRef(hoisted.isLoading.value),
      isSaving: vueRef(false),
      isDeleting: vueRef(false),
      loadModules: hoisted.loadModules,
      createModule: hoisted.createModule,
      updateModule: hoisted.updateModule,
      toggleModuleStatus: hoisted.toggleModuleStatus,
      deleteModule: hoisted.deleteModule,
    }),
  }
})

const buildTree = (): ModuleTreeNode[] => [
  node('1', 'Settings', null, [
    node('2', 'Access', 1, [node('3', 'Audit', 2)]),
    node('4', 'Modules', 1),
  ]),
  node('5', 'Dashboard', null),
]

const MenuStub = {
  props: ['moduleName'],
  emits: ['add-submodule', 'edit', 'history', 'delete'],
  template: `<div :data-menu="moduleName">
    <button v-for="e in ['add-submodule','edit','history','delete']" :key="e" :data-action="e" @click.stop="$emit(e)" />
  </div>`,
}

const createWrapper = () =>
  mount(ModuleManagementView, {
    global: {
      stubs: {
        PageLayout: { props: ['title'], template: '<div><h1>{{ title }}</h1><slot /></div>' },
        AppToast: true,
        AppDialog: {
          props: ['visible', 'header'],
          template: '<div v-if="visible" data-test="dialog">{{ header }}<slot /></div>',
        },
        DialogFooter: true,
        ModuleForm: {
          props: ['presetParentId', 'initialData'],
          template:
            '<div data-test="form" :data-parent="presetParentId" :data-edit="initialData?.id" />',
        },
        TableSearch: {
          props: ['modelValue', 'inputId'],
          emits: ['update:modelValue', 'search'],
          template:
            '<input data-test="search" :id="inputId" :value="modelValue" @change="$emit(\'search\', $event.target.value)" />',
        },
        RoleAccordionSkeleton: { template: '<div data-test="skeleton" />' },
        NoData: {
          props: ['title', 'variant'],
          template: '<div data-test="no-data" :data-variant="variant">{{ title }}</div>',
        },
        AppToggleSwitch: true,
        ModuleActionMenu: MenuStub,
        AppButton: {
          props: ['label'],
          emits: ['click'],
          template: '<button class="app-button" @click="$emit(\'click\')">{{ label }}</button>',
        },
        ConfirmDialog: {
          props: ['visible', 'message'],
          template: '<div v-if="visible" data-test="confirm-msg">{{ message }}</div>',
        },
        HistoryDrawer: true,
      },
    },
  })

const search = async (wrapper: ReturnType<typeof createWrapper>, value: string) => {
  const input = wrapper.get('[data-test="search"]')
  await input.setValue(value)
  await input.trigger('change')
}

const headerToggle = (wrapper: ReturnType<typeof createWrapper>, id: string) =>
  wrapper.get(`[aria-controls="module-sub-modules-${id}"]`)

const subRowIds = (wrapper: ReturnType<typeof createWrapper>) =>
  wrapper.findAll('[data-testid^="sub-module-row-"]').map((r) => r.attributes('data-testid'))

describe('ModuleManagementView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hoisted.tree.value = buildTree()
    hoisted.isLoading.value = false
    hoisted.canCreate.value = true
    hoisted.canUpdate.value = true
    hoisted.canDelete.value = true
  })

  it('loads all modules and renders each root as a collapsed accordion', () => {
    const wrapper = createWrapper()
    expect(hoisted.loadModules).toHaveBeenCalledWith(true)
    expect(wrapper.find('[data-testid="module-accordion-1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="module-accordion-5"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('3 sub-modules')
    expect(headerToggle(wrapper, '1').attributes('aria-expanded')).toBe('false')
    expect(subRowIds(wrapper)).toEqual([])
  })

  it('does not render type badges or inline action buttons', async () => {
    const wrapper = createWrapper()
    await headerToggle(wrapper, '1').trigger('click')
    const badges = wrapper.findAllComponents({ name: 'AppBadge' }).map((b) => b.props('value'))
    expect(badges.length).toBeGreaterThan(0)
    expect(badges).not.toContain('Module')
    expect(badges).not.toContain('Sub-module')
    for (const title of ['View History', 'Edit Module', 'Delete Module'])
      expect(wrapper.find(`button[title="${title}"]`).exists()).toBe(false)
    expect(wrapper.findAll('.app-button').map((b) => b.text())).toEqual(['Add Module'])
  })

  it('expands and collapses a root from its header', async () => {
    const wrapper = createWrapper()
    await headerToggle(wrapper, '1').trigger('click')
    expect(subRowIds(wrapper)).toEqual(['sub-module-row-2', 'sub-module-row-3', 'sub-module-row-4'])
    await headerToggle(wrapper, '1').trigger('click')
    expect(subRowIds(wrapper)).toEqual([])
  })

  it('shows the skeleton while loading', () => {
    hoisted.isLoading.value = true
    const wrapper = createWrapper()
    expect(wrapper.find('[data-test="skeleton"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="module-accordion-1"]').exists()).toBe(false)
  })

  it('shows the empty state when no modules exist', () => {
    hoisted.tree.value = []
    const noData = createWrapper().get('[data-test="no-data"]')
    expect(noData.text()).toBe('No modules found')
    expect(noData.attributes('data-variant')).toBeUndefined()
  })

  it('reveals a nested match with its ancestors and hides other roots', async () => {
    const wrapper = createWrapper()
    await search(wrapper, 'aud')
    expect(wrapper.find('[data-testid="module-accordion-5"]').exists()).toBe(false)
    expect(headerToggle(wrapper, '1').attributes('aria-expanded')).toBe('true')
    expect(subRowIds(wrapper)).toEqual(['sub-module-row-2', 'sub-module-row-3'])
  })

  it('shows a no-results state when the search matches nothing', async () => {
    const wrapper = createWrapper()
    await search(wrapper, 'zzz')
    const noData = wrapper.get('[data-test="no-data"]')
    expect(noData.attributes('data-variant')).toBe('no-results')
    expect(noData.text()).toBe('No matching modules')
  })

  it('restores the previous expand state when the search is cleared', async () => {
    const wrapper = createWrapper()
    await headerToggle(wrapper, '1').trigger('click')
    await search(wrapper, 'dash')
    expect(headerToggle(wrapper, '5').attributes('aria-expanded')).toBe('true')
    await search(wrapper, '')
    expect(headerToggle(wrapper, '1').attributes('aria-expanded')).toBe('true')
    expect(headerToggle(wrapper, '5').attributes('aria-expanded')).toBe('false')
  })

  it('shows Add Module only with create permission', async () => {
    const allowed = createWrapper()
    await allowed.get('header .app-button').trigger('click')
    expect(allowed.get('[data-test="dialog"]').text()).toContain('Add Module')

    hoisted.canCreate.value = false
    const denied = createWrapper()
    expect(denied.find('header').text()).not.toContain('Add Module')
    expect(denied.find('[data-test="search"]').exists()).toBe(true)
  })

  it('opens the create dialog with the module preselected as parent', async () => {
    const wrapper = createWrapper()
    await headerToggle(wrapper, '1').trigger('click')
    await wrapper.get('[data-menu="Access"] [data-action="add-submodule"]').trigger('click')
    expect(wrapper.get('[data-test="dialog"]').text()).toContain('Add Sub-module under Access')
    expect(wrapper.get('[data-test="form"]').attributes('data-parent')).toBe('2')
  })

  it('opens the edit dialog for the chosen module', async () => {
    const wrapper = createWrapper()
    await wrapper.get('[data-menu="Dashboard"] [data-action="edit"]').trigger('click')
    expect(wrapper.get('[data-test="dialog"]').text()).toContain('Edit Module: Dashboard')
    expect(wrapper.get('[data-test="form"]').attributes('data-edit')).toBe('5')
  })

  it('opens the module history for the chosen module', async () => {
    const wrapper = createWrapper()
    await headerToggle(wrapper, '1').trigger('click')
    await wrapper.get('[data-menu="Audit"] [data-action="history"]').trigger('click')
    await flushPromises()
    expect(hoisted.loadHistory).toHaveBeenCalledWith(
      'module',
      '3',
      expect.objectContaining({ kind: 'module', name: 'Audit' }),
    )
  })

  it('keeps the cascade-delete warning, even when opened from a search result', async () => {
    const wrapper = createWrapper()
    await wrapper.get('[data-menu="Settings"] [data-action="delete"]').trigger('click')
    expect(wrapper.get('[data-test="confirm-msg"]').text()).toContain(
      '3 nested sub-module(s) and all linked role permissions',
    )
  })

  it('passes the full subtree to status updates while searching', async () => {
    const wrapper = createWrapper()
    await search(wrapper, 'aud')
    const settings = wrapper.findComponent({ name: 'ModuleAccordionItem' })
    settings.vm.$emit('toggle-status', settings.props('node'), false)
    expect(hoisted.toggleModuleStatus).toHaveBeenCalledWith(hoisted.tree.value[0], false)
    expect(hoisted.toggleModuleStatus.mock.calls[0]![0].subModules).toHaveLength(2)
  })
})
