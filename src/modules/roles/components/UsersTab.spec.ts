import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import UsersTab from './UsersTab.vue'
import { parseUserCsvPreview } from '@/modules/roles/utils/userImport'

const state = vi.hoisted(() => ({
  uploadUsersCsv: vi.fn(),
  refreshUsers: vi.fn(),
  createUser: vi.fn(),
  editUser: vi.fn(),
  deleteUser: vi.fn(),
  loadHistory: vi.fn(),
  userRows: [] as Array<Record<string, unknown>>,
  canCreate: true,
  lookupsMissing: false,
  fetchInitialData: vi.fn(),
}))

vi.mock('@/modules/roles/composables/useUser', async () => {
  const { ref } = await import('vue')
  return {
    useUsers: () => ({
      users: ref(
        state.userRows.length
          ? state.userRows
          : [
              {
                id: 'user-1',
                name: 'Nisha Rao',
                employeeId: 'IN284',
                email: 'nisha@example.com',
                dob: '1991-06-14',
                team: 'Operations',
                teamId: 'team-1',
                roles: [
                  { role: 'Normal User', roleId: 'role-normal' },
                  { role: 'AdminHR', roleId: 'role-admin' },
                ],
                isActive: true,
              },
            ],
      ),
      roles: ref(state.lookupsMissing ? [] : [{ label: 'Normal User', value: 'role-normal' }]),
      teams: ref(state.lookupsMissing ? [] : [{ label: 'Operations', value: 'team-1' }]),
      isLoading: ref(false),
      loadError: ref(null),
      totalRecords: ref(0),
      pageSize: ref(10),
      fetchInitialData: state.fetchInitialData,
      statusOptions: [],
      createUser: state.createUser,
      editUser: state.editUser,
      deleteUser: state.deleteUser,
      onLazyLoad: vi.fn(),
      refreshUsers: state.refreshUsers,
    }),
  }
})
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({
    canCreate: ref(state.canCreate),
    canUpdate: ref(true),
    canDelete: ref(true),
    canRead: ref(true),
  }),
}))
vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyDrawerVisible: ref(false),
    historyData: ref([]),
    loading: ref(false),
    error: ref(null),
    historySubject: ref(null),
    loadHistory: state.loadHistory,
  }),
}))
vi.mock('@/modules/roles/services/userImportService', () => ({
  uploadUsersCsv: state.uploadUsersCsv,
}))
vi.mock('@/core/auth/authStore', () => ({ useAuthStore: () => ({ accessToken: null }) }))
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: vi.fn() }) }))

const DialogStub = defineComponent({
  props: { visible: Boolean },
  emits: ['update:visible', 'hide'],
  template:
    '<div v-if="visible"><slot /><slot name="footer" /><button data-test="dialog-hide" @click="$emit(\'update:visible\', false); $emit(\'hide\')">Close dialog</button></div>',
})
const AppButtonStub = defineComponent({
  props: ['label', 'disabled', 'loading'],
  emits: ['click'],
  template:
    '<button :disabled="disabled || loading" @click="$emit(\'click\', $event)">{{ label }}</button>',
})
const DialogFooterStub = defineComponent({
  props: ['saveLabel', 'saveDisabled', 'saveLoading'],
  emits: ['submit', 'cancel'],
  template:
    '<button data-test="import-submit" :disabled="saveDisabled || saveLoading" @click="$emit(\'submit\')">{{ saveLabel }}</button>',
})
const ActionButtonStub = defineComponent({
  props: ['title'],
  emits: ['click'],
  template: '<button :title="title" @click="$emit(\'click\', $event)">Actions</button>',
})
const MenuStub = defineComponent({
  props: ['model'],
  setup(_props, { expose }) {
    const toggle = vi.fn()
    expose({ toggle })
    return { toggle }
  },
  template:
    '<div><button v-for="item in model" :key="item.label" @click="item.command?.()">{{ item.label }}</button></div>',
})
const UserFormStub = defineComponent({
  props: ['isLoading'],
  emits: ['submit', 'cancel'],
  setup(_props, { expose, emit }) {
    const onSubmit = () =>
      emit('submit', {
        id: 'user-new',
        name: 'New User',
        employeeId: 'TR777',
        dob: new Date(1990, 0, 1),
        email: 'new.user@example.com',
        teamId: 'team-1',
        roles: ['role-normal'],
        isActive: true,
      })
    expose({ resetForm: vi.fn(), onSubmit })
    return { onSubmit }
  },
  template:
    '<div><button data-test="user-submit" :disabled="isLoading" @click="onSubmit">Save user</button><button data-test="user-cancel" @click="$emit(\'cancel\')">Cancel user</button></div>',
})
const ConfirmDialogStub = defineComponent({
  props: ['visible', 'loading'],
  emits: ['confirm', 'update:visible'],
  template:
    '<button v-if="visible" data-test="confirm-delete" @click="$emit(\'confirm\'); $emit(\'update:visible\', false)">Confirm delete</button>',
})
const TableSearchStub = defineComponent({
  emits: ['search', 'update:modelValue'],
  template: '<button data-test="search" @click="$emit(\'search\')">Search</button>',
})
const HistoryDrawerStub = defineComponent({
  props: ['visible'],
  emits: ['update:visible'],
  template:
    '<button data-test="history-close" @click="$emit(\'update:visible\', false)">Close history</button>',
})
const BaseTableStub = defineComponent({
  props: ['rows'],
  template: `
    <div>
      <slot name="table-header" />
      <div v-for="row in rows" :key="row.id">
        <slot name="body-name" :row="row" />
        <slot name="body-email" :row="row" />
        <slot name="body-team" :row="row" />
        <slot name="body-designation" :row="row" />
        <slot name="body-roles" :row="row" />
        <slot name="body-isActive" :row="row" />
        <slot name="actions" :row="row" />
      </div>
    </div>`,
})

const mountUsersTab = () =>
  mount(UsersTab, {
    global: {
      directives: {
        tooltip: {
          mounted: (el: HTMLElement, binding: { value: { value: string } }) => {
            el.dataset.tooltip = binding.value.value
          },
        },
      },
      stubs: {
        BaseTable: BaseTableStub,
        AppDialog: DialogStub,
        AppButton: AppButtonStub,
        ActionButton: ActionButtonStub,
        ConfirmDialog: ConfirmDialogStub,
        DialogFooter: DialogFooterStub,
        HistoryDrawer: HistoryDrawerStub,
        TableSearch: TableSearchStub,
        AppMenu: MenuStub,
        AppToggleSwitch: true,
        UserForm: UserFormStub,
      },
    },
  })

const validCsv = [
  'Name,Email,EmployeeId,DateOfBirth,Team,Role,Status',
  'Nisha Rao,nisha.new@example.com,IN284,14/06/1991,Operations,Normal User,Active',
].join('\n')

const chooseCsv = async (wrapper: ReturnType<typeof mountUsersTab>, contents = validCsv) => {
  const input = wrapper.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', {
    configurable: true,
    value: [{ name: 'users.csv', text: async () => contents }],
  })
  await input.trigger('change')
  await flushPromises()
}

const openImport = async (wrapper: ReturnType<typeof mountUsersTab>) => {
  await clickText(wrapper, 'Import users')
  await flushPromises()
  await chooseCsv(wrapper)
}

const clickText = async (wrapper: ReturnType<typeof mountUsersTab>, text: string) => {
  const button = wrapper.findAll('button').find((item) => item.text() === text)
  expect(button, `Expected a button named ${text}`).toBeDefined()
  await button!.trigger('click')
  await flushPromises()
}

describe('UsersTab CSV import', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.userRows = []
    state.canCreate = true
    state.lookupsMissing = false
    state.fetchInitialData.mockResolvedValue(undefined)
    state.createUser.mockResolvedValue(true)
    state.editUser.mockResolvedValue(undefined)
    state.deleteUser.mockResolvedValue(true)
  })

  it('opens the user dialog immediately and keeps it disabled until lookups load', async () => {
    state.lookupsMissing = true
    let finishLookups: () => void = () => {}
    state.fetchInitialData.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishLookups = resolve
      }),
    )
    const wrapper = mountUsersTab()

    await clickText(wrapper, 'Create User')
    // Visible straight away, before the role/team request has finished
    const submit = wrapper.get('[data-test="user-submit"]')
    expect(submit.attributes('disabled')).toBeDefined()
    expect(state.fetchInitialData).toHaveBeenCalledOnce()

    finishLookups()
    await flushPromises()
    expect(wrapper.get('[data-test="user-submit"]').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('supports create, search, user actions, status content, and dialog close handlers', async () => {
    const wrapper = mountUsersTab()

    expect(wrapper.text()).toContain('Nisha Rao')
    expect(wrapper.text()).toContain('AdminHR')
    // Normal User is implied when a user holds other roles, so it is not badged
    expect(wrapper.text()).not.toContain('Normal User')
    expect(wrapper.text()).toContain('Active')

    await wrapper.get('[data-test="search"]').trigger('click')
    await wrapper.get('button[title="Actions for Nisha Rao"]').trigger('click')
    await clickText(wrapper, 'History')
    expect(state.loadHistory).toHaveBeenCalledWith(
      'user',
      'user-1',
      expect.objectContaining({ kind: 'user', name: 'Nisha Rao' }),
    )

    await clickText(wrapper, 'Edit')
    await wrapper.get('[data-test="user-submit"]').trigger('click')
    await flushPromises()
    expect(state.editUser).toHaveBeenCalled()

    await clickText(wrapper, 'Delete')
    await wrapper.get('[data-test="confirm-delete"]').trigger('click')
    await flushPromises()
    expect(state.deleteUser).toHaveBeenCalled()

    await clickText(wrapper, 'Create User')
    await wrapper.get('[data-test="dialog-hide"]').trigger('click')
    await clickText(wrapper, 'Create User')
    await wrapper.get('[data-test="user-cancel"]').trigger('click')
    await clickText(wrapper, 'Create User')
    await wrapper.get('[data-test="user-submit"]').trigger('click')
    await flushPromises()
    expect(state.createUser).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('shows loading on the delete button until the single user delete finishes', async () => {
    let finishDelete: (success: boolean) => void = () => {}
    state.deleteUser.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        finishDelete = resolve
      }),
    )
    const wrapper = mountUsersTab()
    const dialog = wrapper.findAllComponents(ConfirmDialogStub)[0]!

    await wrapper.get('button[title="Actions for Nisha Rao"]').trigger('click')
    await clickText(wrapper, 'Delete')
    expect(dialog.props('loading')).toBe(false)

    dialog.vm.$emit('confirm')
    await flushPromises()
    expect(dialog.props('loading')).toBe(true)

    dialog.vm.$emit('confirm')
    await flushPromises()
    expect(state.deleteUser).toHaveBeenCalledOnce()

    finishDelete(true)
    await flushPromises()
    expect(dialog.props('loading')).toBe(false)
    wrapper.unmount()
  })

  it('renders one role, other roles before Normal User, and a fallback when empty', () => {
    const user = (id: string, roles: Array<{ role: string; roleId: string }>) => ({
      id,
      name: id,
      employeeId: id,
      email: `${id}@example.com`,
      dob: '1991-06-14',
      team: 'Operations',
      teamId: 'team-1',
      roles,
      isActive: true,
    })
    state.userRows = [
      user('single-role', [{ role: 'Manager', roleId: 'role-manager' }]),
      user('multiple-roles', [
        { role: 'Normal User', roleId: 'role-normal' },
        { role: 'AdminHR', roleId: 'role-admin' },
      ]),
      user('no-role', []),
      user('normal-only', [{ role: 'Normal User', roleId: 'role-normal' }]),
    ]

    const wrapper = mountUsersTab()
    expect(wrapper.text()).toContain('Manager')
    expect(wrapper.text()).toContain('AdminHR')
    // Normal User is listed last, so for multi-role users it sits behind the +count chip
    expect(wrapper.text().match(/Normal User/g)).toHaveLength(1)
    expect(wrapper.text()).toContain('N/A')
    wrapper.unmount()
  })

  it('collapses several roles to the first plus a +count chip with every role in its tooltip', () => {
    const row = {
      id: 'many-roles',
      name: 'Many Roles',
      employeeId: 'IN1',
      email: 'many@example.com',
      dob: '1991-06-14',
      team: 'Operations',
      teamId: 'team-1',
      isActive: true,
    }
    state.userRows = [
      {
        ...row,
        roles: [
          { role: 'Normal User', roleId: 'role-normal' },
          { role: 'AdminHR', roleId: 'role-admin' },
          { role: 'Manager', roleId: 'role-manager' },
          { role: 'Finance', roleId: 'role-finance' },
        ],
      },
    ]

    const wrapper = mountUsersTab()
    expect(wrapper.text()).toContain('AdminHR')
    expect(wrapper.text()).not.toContain('Manager')
    const chip = wrapper.get('[data-testid="user-more-roles"]')
    expect(chip.text()).toBe('+3')
    expect((chip.element as HTMLElement).dataset.tooltip).toBe(
      'AdminHR\nManager\nFinance\nNormal User',
    )
    wrapper.unmount()
  })

  it('shows no +count chip for a single role, and the designation or a fallback', () => {
    const row = {
      name: 'Single Role',
      employeeId: 'IN2',
      email: 'single@example.com',
      dob: '1991-06-14',
      team: 'Operations',
      teamId: 'team-1',
      roles: [{ role: 'Manager', roleId: 'role-manager' }],
      isActive: true,
    }
    state.userRows = [{ ...row, id: 'with-designation', designation: 'Finance Manager' }]
    const withDesignation = mountUsersTab()
    expect(withDesignation.text()).toContain('Finance Manager')
    expect(withDesignation.find('[data-testid="user-more-roles"]').exists()).toBe(false)
    expect(withDesignation.text()).not.toContain('N/A')
    withDesignation.unmount()

    state.userRows = [{ ...row, id: 'no-designation' }]
    const withoutDesignation = mountUsersTab()
    expect(withoutDesignation.text()).toContain('N/A')
    withoutDesignation.unmount()
  })

  it('keeps Import CSV enabled and shows validation when pressed without a file', async () => {
    const wrapper = mountUsersTab()
    await clickText(wrapper, 'Import users')
    await flushPromises()

    const submit = wrapper.get('[data-test="import-submit"]')
    expect((submit.element as HTMLButtonElement).disabled).toBe(false)
    expect(wrapper.text()).not.toContain('Choose a CSV file to import.')

    await submit.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Choose a CSV file to import.')
    expect(state.uploadUsersCsv).not.toHaveBeenCalled()

    await chooseCsv(wrapper)
    expect(wrapper.text()).not.toContain('Choose a CSV file to import.')
    wrapper.unmount()
  })

  it('keeps the file error and does not upload when pressed with an invalid CSV', async () => {
    const wrapper = mountUsersTab()
    await clickText(wrapper, 'Import users')
    await flushPromises()
    await chooseCsv(wrapper, 'Name,Email')
    const fileError = 'The CSV must include a header and at least one user row.'
    expect(wrapper.text()).toContain(fileError)

    const submit = wrapper.get('[data-test="import-submit"]')
    expect((submit.element as HTMLButtonElement).disabled).toBe(false)
    await submit.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain(fileError)
    expect(wrapper.text()).not.toContain('Choose a CSV file to import.')
    expect(state.uploadUsersCsv).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('hides CSV import when the user lacks create permission', () => {
    state.canCreate = false
    const wrapper = mountUsersTab()
    expect(wrapper.text()).not.toContain('Import users')
    wrapper.unmount()
  })

  it('shows loading and blocks repeated user create and edit submissions', async () => {
    let resolveCreate!: (success: boolean) => void
    state.createUser.mockReturnValueOnce(new Promise((resolve) => (resolveCreate = resolve)))
    const wrapper = mountUsersTab()
    await clickText(wrapper, 'Create User')
    const createButton = wrapper.get('[data-test="user-submit"]')
    await createButton.trigger('click')
    await flushPromises()
    expect((createButton.element as HTMLButtonElement).disabled).toBe(true)
    await createButton.trigger('click')
    expect(state.createUser).toHaveBeenCalledTimes(1)
    resolveCreate(true)
    await flushPromises()

    let resolveEdit!: () => void
    state.editUser.mockReturnValueOnce(new Promise<void>((resolve) => (resolveEdit = resolve)))
    await clickText(wrapper, 'Edit')
    const editButton = wrapper.get('[data-test="user-submit"]')
    await editButton.trigger('click')
    await flushPromises()
    expect((editButton.element as HTMLButtonElement).disabled).toBe(true)
    await editButton.trigger('click')
    expect(state.editUser).toHaveBeenCalledTimes(1)
    resolveEdit()
    await flushPromises()
    wrapper.unmount()
  })

  it('provides a downloadable template that includes the full required header and parses', async () => {
    const wrapper = mountUsersTab()
    await clickText(wrapper, 'Import users')
    const href = wrapper.get('a[download="users-template.csv"]').attributes('href')!
    const sample = decodeURIComponent(href.slice(href.indexOf(',') + 1))
    const [header, sampleRow] = sample.trim().split(/\r?\n/)

    expect(header).toBe('Name,Email,EmployeeId,DateOfBirth,Team,Role,Status')
    expect(sampleRow).toBe('test,test@shraddha.com,IN2376,14/06/1991,frontend,Intern,Active')
    const rows = parseUserCsvPreview(sample)
    expect(rows).toHaveLength(1)
    state.uploadUsersCsv.mockResolvedValueOnce({
      totalProcessed: 1,
      successCount: 1,
      failureCount: 0,
      message: '1 user imported successfully.',
      importedUsers: [],
    })
    await chooseCsv(wrapper, sample)
    expect(wrapper.get('[aria-label="Selected CSV file"]').text()).toContain('users.csv')
    const preview = wrapper.get('#csv-preview')
    expect(preview.attributes('tabindex')).toBe('0')
    await wrapper.get('[data-test="import-submit"]').trigger('click')
    await flushPromises()
    expect(state.uploadUsersCsv).toHaveBeenCalledTimes(1)
    expect(state.refreshUsers).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('prevents duplicate submissions while pending and refreshes after success', async () => {
    let resolveUpload!: (value: {
      successCount: number
      failureCount: number
      message: string
      importedUsers: []
    }) => void
    state.uploadUsersCsv.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveUpload = resolve
      }),
    )
    const wrapper = mountUsersTab()
    await openImport(wrapper)

    const submit = wrapper.get('[data-test="import-submit"]')
    expect((submit.element as HTMLButtonElement).disabled).toBe(false)
    await submit.trigger('click')
    expect(state.uploadUsersCsv).toHaveBeenCalledTimes(1)
    await flushPromises()
    expect((submit.element as HTMLButtonElement).disabled).toBe(true)
    await submit.trigger('click')
    expect(state.uploadUsersCsv).toHaveBeenCalledTimes(1)

    resolveUpload({
      successCount: 1,
      failureCount: 0,
      message: '1 user imported successfully.',
      importedUsers: [],
    })
    await flushPromises()
    expect(state.refreshUsers).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('1 user imported successfully.')
    wrapper.unmount()
  })

  it('shows structured 422 row errors and does not refresh the directory', async () => {
    state.uploadUsersCsv.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 422,
        data: {
          message: 'CSV validation failed.',
          errors: [
            {
              row: 2,
              column: 'Email',
              value: 'nisha.new@example.com',
              reason: 'Email already exists in the database.',
            },
          ],
        },
      },
    })
    const wrapper = mountUsersTab()
    await openImport(wrapper)
    await wrapper.get('[data-test="import-submit"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'Row 2, Email (nisha.new@example.com): Email already exists in the database.',
    )
    expect(state.refreshUsers).not.toHaveBeenCalled()
    expect((wrapper.get('[data-test="import-submit"]').element as HTMLButtonElement).disabled).toBe(
      false,
    )
    await wrapper.get('[data-test="dialog-hide"]').trigger('click')
    wrapper.unmount()
  })

  it('allows retry after an unexpected upload failure', async () => {
    state.uploadUsersCsv
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({
        successCount: 1,
        failureCount: 0,
        message: '1 user imported successfully.',
        importedUsers: [],
      })
    const wrapper = mountUsersTab()
    await openImport(wrapper)
    await wrapper.get('[data-test="import-submit"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('Network unavailable')
    expect((wrapper.get('[data-test="import-submit"]').element as HTMLButtonElement).disabled).toBe(
      false,
    )
    await wrapper.get('[data-test="import-submit"]').trigger('click')
    await flushPromises()

    expect(state.uploadUsersCsv).toHaveBeenCalledTimes(2)
    expect(state.refreshUsers).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
