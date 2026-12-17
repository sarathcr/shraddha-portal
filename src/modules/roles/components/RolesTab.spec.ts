import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import RolesTab from './RolesTab.vue'
import PrimeVue from 'primevue/config'
import HistoryDrawer from '@/shared/components/HistoryDrawer.vue'

const state = vi.hoisted(() => ({
  roles: [
    {
      id: 'admin',
      roleName: 'Administrator',
      description: 'Manage portal',
      isActive: true,
      modulePermissions: [{ moduleId: 'users', permissions: ['READ', 'UPDATE'] }],
    },
  ],
  onLazyLoad: vi.fn(),
  createRole: vi.fn(),
  editRole: vi.fn(),
  deleteRole: vi.fn(),
  onStatusToggle: vi.fn(),
  loadHistory: vi.fn(),
  toastAdd: vi.fn(),
  canRead: true,
}))

vi.mock('@/shared/composables/useAppToast', () => ({
  useAppToast: () => ({ add: state.toastAdd }),
}))

vi.mock('@/modules/roles/composables/useRole', () => ({
  useRoles: () => ({
    roles: ref(state.roles),
    isLoading: ref(false),
    createRole: state.createRole,
    editRole: state.editRole,
    deleteRole: state.deleteRole,
    onStatusToggle: state.onStatusToggle,
    totalRecords: ref(1),
    pageNumber: ref(1),
    pageSize: ref(20),
    onLazyLoad: state.onLazyLoad,
  }),
}))
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({
    canCreate: ref(true),
    canUpdate: ref(true),
    canDelete: ref(true),
    canRead: ref(state.canRead),
  }),
}))
vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyDrawerVisible: ref(false),
    historyData: ref([]),
    loading: ref(true),
    error: ref('Boom'),
    historySubject: ref({ kind: 'role', name: 'Administrator' }),
    loadHistory: state.loadHistory,
  }),
}))
vi.mock('@/core/permissions/permissionStore', () => ({
  usePermissionStore: () => ({
    moduleIdToNameMap: { users: 'Users' },
    availableModules: [],
    fetchAvailableModules: vi.fn().mockResolvedValue([]),
  }),
}))

const historyStubs = {
  Dialog: true,
  AppButton: true,
  ActionButton: true,
  ConfirmDialog: true,
  DialogFooter: true,
  HistoryDrawer: { props: ['loading', 'error', 'title', 'subject'], template: '<div />' },
  RoleForm: true,
  ToggleSwitch: true,
  PermissionModuleCard: true,
  Menu: {
    props: ['model'],
    template:
      '<div><button v-for="item in model" :key="item.label" @click="item.command()">{{ item.label }}</button></div>',
  },
}

describe('RolesTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.canRead = true
  })

  it('loads the selected role history from History', async () => {
    const wrapper = mount(RolesTab, { global: { stubs: historyStubs } })
    const viewHistory = wrapper.findAll('button').find((b) => b.text() === 'History')
    expect(viewHistory).toBeDefined()
    await viewHistory!.trigger('click')
    expect(state.loadHistory).toHaveBeenCalledWith('role', 'admin', {
      kind: 'role',
      name: 'Administrator',
      description: 'Manage portal',
      status: true,
    })
  })

  it('falls back to No description for a role without one', async () => {
    state.roles.push({
      id: 'viewer',
      roleName: 'Viewer',
      description: ' ',
      isActive: false,
      modulePermissions: [],
    })
    try {
      const wrapper = mount(RolesTab, { global: { stubs: historyStubs } })
      const buttons = wrapper.findAll('button').filter((b) => b.text() === 'History')
      await buttons[1]!.trigger('click')
      expect(state.loadHistory).toHaveBeenCalledWith('role', 'viewer', {
        kind: 'role',
        name: 'Viewer',
        description: 'No description',
        status: false,
      })
    } finally {
      state.roles.pop()
    }
  })

  it('passes the history title, subject, loading, and error state to the drawer', () => {
    const drawer = mount(RolesTab, { global: { stubs: historyStubs } }).findComponent(HistoryDrawer)
    expect(drawer.props('loading')).toBe(true)
    expect(drawer.props('error')).toBe('Boom')
    expect(drawer.props('title')).toBe('Role History')
    expect(drawer.props('subject')).toEqual({ kind: 'role', name: 'Administrator' })
  })

  it('hides History without RolesAndAccess read permission', () => {
    state.canRead = false
    const wrapper = mount(RolesTab, { global: { stubs: historyStubs } })
    expect(wrapper.text()).not.toContain('History')
  })

  it('shows loading on the delete button until the role delete finishes', async () => {
    let finishDelete: (success: boolean) => void = () => {}
    state.deleteRole.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        finishDelete = resolve
      }),
    )
    const ConfirmDialogStub = {
      props: ['visible', 'loading'],
      emits: ['confirm'],
      template: '<div />',
    }
    const wrapper = mount(RolesTab, {
      global: { stubs: { ...historyStubs, ConfirmDialog: ConfirmDialogStub } },
    })
    const dialog = wrapper.findComponent(ConfirmDialogStub)

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Delete')!
      .trigger('click')
    expect(dialog.props('visible')).toBe(true)
    expect(dialog.props('loading')).toBe(false)

    dialog.vm.$emit('confirm')
    await flushPromises()
    expect(dialog.props('loading')).toBe(true)

    dialog.vm.$emit('confirm')
    await flushPromises()
    expect(state.deleteRole).toHaveBeenCalledOnce()

    finishDelete(true)
    await flushPromises()
    expect(dialog.props('loading')).toBe(false)
    expect(dialog.props('visible')).toBe(false)
  })

  it('shows role permissions under the expandable role title and retains row actions', async () => {
    const wrapper = mount(RolesTab, {
      global: {
        stubs: {
          Dialog: true,
          AppButton: true,
          ActionButton: true,
          ConfirmDialog: true,
          DialogFooter: true,
          HistoryDrawer: true,
          RoleForm: true,
          ToggleSwitch: true,
          PermissionModuleCard: {
            props: ['title', 'modelValue'],
            template: '<div>{{ title }} {{ modelValue.join(" ") }}</div>',
          },
        },
      },
    })
    const title = wrapper.get('button[aria-label="Show permissions for Administrator"]')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(title.get('span.truncate').classes()).toContain('text-role-card-title')
    expect(wrapper.text()).not.toContain('Security Roles')
    await title.trigger('click')
    expect(title.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('#role-permissions-admin').text()).toContain('Users')
    expect(wrapper.get('#role-permissions-admin').text()).toContain('READ')
    expect(wrapper.get('#role-permissions-admin').text()).toContain('UPDATE')
    expect(wrapper.find('[title="Actions for Administrator"]').exists()).toBe(true)
  })

  describe('Save Permissions', () => {
    const PermissionModuleCardStub = {
      props: ['title', 'moduleId', 'modelValue'],
      emits: ['update:modelValue'],
      template: `<div :data-module="moduleId">{{ title }}: {{ modelValue.join(' ') }}
        <button :data-clear="moduleId" @click="$emit('update:modelValue', [])">clear</button>
        <button :data-add-delete="moduleId" @click="$emit('update:modelValue', [...modelValue, 'DELETE'])">add</button>
      </div>`,
    }
    const AppButtonStub = {
      props: ['label', 'disabled', 'loading'],
      emits: ['click'],
      template: '<button :disabled="disabled" @click="$emit(\'click\')">{{ label }}</button>',
    }
    const mountExpanded = async () => {
      const wrapper = mount(RolesTab, {
        global: {
          stubs: {
            ...historyStubs,
            AppButton: AppButtonStub,
            PermissionModuleCard: PermissionModuleCardStub,
          },
        },
      })
      await wrapper.get('button[aria-label="Show permissions for Administrator"]').trigger('click')
      return wrapper
    }
    const saveButton = (wrapper: Awaited<ReturnType<typeof mountExpanded>>) =>
      wrapper.get('button[aria-label="Save permissions for Administrator"]')
    const usersCard = (wrapper: Awaited<ReturnType<typeof mountExpanded>>) =>
      wrapper.get('[data-module="role-admin-users"]')

    it('stays enabled after every permission is cleared', async () => {
      const wrapper = await mountExpanded()
      expect(saveButton(wrapper).attributes('disabled')).toBeDefined()

      await wrapper.get('[data-clear="role-admin-users"]').trigger('click')

      expect(usersCard(wrapper).text()).not.toContain('READ')
      expect(saveButton(wrapper).attributes('disabled')).toBeUndefined()
    })

    it('shows the validation toast and restores the saved values when nothing is selected', async () => {
      const wrapper = await mountExpanded()
      await wrapper.get('[data-clear="role-admin-users"]').trigger('click')

      await saveButton(wrapper).trigger('click')
      await flushPromises()

      expect(state.toastAdd).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'error',
          detail: 'At least one module needs to be selected.',
        }),
      )
      expect(state.editRole).not.toHaveBeenCalled()
      expect(usersCard(wrapper).text()).toContain('Users: READ UPDATE')
      expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    })

    it('restores the saved values when editRole fails', async () => {
      state.editRole.mockResolvedValueOnce(false)
      const wrapper = await mountExpanded()
      await wrapper.get('[data-add-delete="role-admin-users"]').trigger('click')
      expect(usersCard(wrapper).text()).toContain('Users: READ UPDATE DELETE')

      await saveButton(wrapper).trigger('click')
      await flushPromises()

      expect(state.editRole).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'admin',
          modulePermissions: [{ moduleId: 'users', permissions: ['READ', 'UPDATE', 'DELETE'] }],
        }),
      )
      expect(usersCard(wrapper).text()).toContain('Users: READ UPDATE')
      expect(usersCard(wrapper).text()).not.toContain('DELETE')
      expect(saveButton(wrapper).text()).toBe('Save Permissions')
    })
  })

  describe('role inactivation', () => {
    const ConfirmDialogStub = {
      props: ['visible', 'title', 'message', 'confirmLabel', 'confirmVariant', 'loading'],
      emits: ['update:visible', 'confirm', 'cancel'],
      template: `<div v-if="visible" data-confirm-dialog :data-title="title">{{ title }} {{ message }}
        <button data-dialog-cancel @click="$emit('update:visible', false); $emit('cancel')">Cancel</button>
        <button data-dialog-save @click="$emit('confirm')">{{ confirmLabel }}</button>
      </div>`,
    }
    const mountTab = () =>
      mount(RolesTab, {
        global: {
          plugins: [PrimeVue],
          stubs: { ...historyStubs, ToggleSwitch: false, ConfirmDialog: ConfirmDialogStub },
        },
      })
    type Wrapper = ReturnType<typeof mountTab>
    const toggle = (wrapper: Wrapper) =>
      wrapper.get<HTMLButtonElement>('button[role="switch"][aria-label^="Set Administrator"]')
    const inactivationDialog = (wrapper: Wrapper) =>
      wrapper
        .findAllComponents(ConfirmDialogStub)
        .find((dialog) => dialog.props('title') === 'Inactivate Role')!
    const switchOff = async (wrapper: Wrapper) => {
      await toggle(wrapper).trigger('click')
      await flushPromises()
    }

    beforeEach(() => {
      state.roles[0]!.isActive = true
    })

    it('opens the confirmation dialog with the role name and sends no request yet', async () => {
      const wrapper = mountTab()
      await switchOff(wrapper)

      const dialog = inactivationDialog(wrapper)
      expect(dialog.props('visible')).toBe(true)
      expect(dialog.props('confirmLabel')).toBe('Save')
      expect(dialog.props('confirmVariant')).toBe('danger')
      expect(dialog.props('message')).toBe(
        'Are you sure you want to inactivate "Administrator"? Users assigned to this role will lose the permissions it grants.',
      )
      expect(state.onStatusToggle).not.toHaveBeenCalled()
      expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
    })

    it('inactivates the role on Save and shows loading while the request runs', async () => {
      let finish: () => void = () => {}
      state.onStatusToggle.mockImplementationOnce(
        (role: { isActive: boolean }, value: boolean) =>
          new Promise<void>((resolve) => {
            finish = () => {
              role.isActive = value
              resolve()
            }
          }),
      )
      const wrapper = mountTab()
      await switchOff(wrapper)

      await wrapper.get('[data-dialog-save]').trigger('click')
      await wrapper.get('[data-dialog-save]').trigger('click')
      expect(inactivationDialog(wrapper).props('loading')).toBe(true)
      expect(state.onStatusToggle).toHaveBeenCalledOnce()
      expect(state.onStatusToggle).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'admin' }),
        false,
      )

      finish()
      await flushPromises()
      expect(inactivationDialog(wrapper).props('visible')).toBe(false)
      expect(toggle(wrapper).attributes('aria-checked')).toBe('false')
    })

    it('keeps the role Active and sends nothing on Cancel', async () => {
      const wrapper = mountTab()
      await switchOff(wrapper)

      await wrapper.get('[data-dialog-cancel]').trigger('click')
      await flushPromises()

      expect(state.onStatusToggle).not.toHaveBeenCalled()
      expect(inactivationDialog(wrapper).props('visible')).toBe(false)
      expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
    })

    it('keeps the role Active when the inactivation request fails', async () => {
      state.onStatusToggle.mockResolvedValueOnce(undefined)
      const wrapper = mountTab()
      await switchOff(wrapper)

      await wrapper.get('[data-dialog-save]').trigger('click')
      await flushPromises()

      expect(state.onStatusToggle).toHaveBeenCalledOnce()
      expect(state.roles[0]!.isActive).toBe(true)
      expect(inactivationDialog(wrapper).props('visible')).toBe(false)
      expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
    })

    it('activates an inactive role straight away with no dialog', async () => {
      state.roles[0]!.isActive = false
      const wrapper = mountTab()
      await toggle(wrapper).trigger('click')
      await flushPromises()

      expect(state.onStatusToggle).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'admin' }),
        true,
      )
      expect(inactivationDialog(wrapper).props('visible')).toBe(false)
    })
  })
})
