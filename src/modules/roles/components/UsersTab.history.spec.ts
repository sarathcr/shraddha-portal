import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import UsersTab from './UsersTab.vue'
import HistoryDrawer from '@/shared/components/HistoryDrawer.vue'

const state = vi.hoisted(() => ({
  canRead: true,
  loadHistory: vi.fn(),
}))

vi.mock('@/core/permissions/permissionStore', () => ({ usePermissionStore: () => ({}) }))
vi.mock('@/core/auth/authStore', () => ({ useAuthStore: () => ({ accessToken: null }) }))
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: vi.fn() }) }))
vi.mock('@/modules/roles/composables/useUser', () => ({
  useUsers: () => ({
    users: ref([
      {
        id: 'user-1001',
        name: 'Nisha Rao',
        employeeId: 'IN284',
        team: 'Operations',
        roles: [
          { role: 'Manager', roleId: 'role-manager' },
          { role: 'Normal User', roleId: 'role-normal' },
        ],
        isActive: true,
      },
      { id: 'user-1003', name: 'Sana Iyer', employeeId: 'IN390', roles: [], isActive: false },
    ]),
    roles: ref([]),
    teams: ref([]),
    isLoading: ref(false),
    loadError: ref(null),
    totalRecords: ref(1),
    pageSize: ref(10),
    fetchInitialData: vi.fn(),
    statusOptions: ref([]),
    createUser: vi.fn(),
    editUser: vi.fn(),
    deleteUser: vi.fn(),
    onLazyLoad: vi.fn(),
    refreshUsers: vi.fn(),
  }),
}))
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({
    canCreate: ref(false),
    canUpdate: ref(false),
    canDelete: ref(false),
    canRead: ref(state.canRead),
  }),
}))
vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyDrawerVisible: ref(true),
    historyData: ref([]),
    loading: ref(true),
    error: ref('Boom'),
    historySubject: ref({ kind: 'user', name: 'Nisha Rao' }),
    loadHistory: state.loadHistory,
  }),
}))

const mountUsersTab = () =>
  mount(UsersTab, {
    global: {
      stubs: {
        Dialog: true,
        AppButton: true,
        ConfirmDialog: true,
        DialogFooter: true,
        TableSearch: true,
        UserForm: true,
        HistoryDrawer: {
          props: ['loading', 'error', 'title', 'subject'],
          template: '<div class="history-drawer" />',
        },
        ActionButton: true,
        BaseTable: {
          props: ['rows'],
          template:
            '<div><div v-for="row in rows" :key="row.id"><slot name="actions" :row="row" /></div></div>',
        },
        Menu: {
          props: ['model'],
          template:
            '<div><button v-for="item in model" :key="item.label" @click="item.command()">{{ item.label }}</button></div>',
        },
      },
    },
  })

describe('UsersTab history', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.canRead = true
  })

  it('loads the selected user role history from History', async () => {
    const wrapper = mountUsersTab()
    const [first, second] = wrapper.findAll('button').filter((b) => b.text() === 'History')
    await first!.trigger('click')
    expect(state.loadHistory).toHaveBeenCalledWith('user', 'user-1001', {
      kind: 'user',
      name: 'Nisha Rao',
      meta: ['IN284'],
      roles: ['Manager', 'Normal User'],
    })
    await second!.trigger('click')
    expect(state.loadHistory).toHaveBeenLastCalledWith('user', 'user-1003', {
      kind: 'user',
      name: 'Sana Iyer',
      meta: ['IN390'],
      roles: [],
    })
  })

  it('passes the history title, subject, loading, and error state to the drawer', () => {
    const drawer = mountUsersTab().findComponent(HistoryDrawer)
    expect(drawer.props('loading')).toBe(true)
    expect(drawer.props('error')).toBe('Boom')
    expect(drawer.props('title')).toBe('User History')
    expect(drawer.props('subject')).toEqual({ kind: 'user', name: 'Nisha Rao' })
  })

  it('hides History without RolesAndAccess read permission', () => {
    state.canRead = false
    const wrapper = mountUsersTab()
    expect(wrapper.text()).not.toContain('History')
  })
})
