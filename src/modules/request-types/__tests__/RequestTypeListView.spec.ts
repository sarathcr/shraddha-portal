import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import RequestTypeListView from '../views/RequestTypeListView.vue'

const perms = vi.hoisted(() => ({ canRead: true, canCreate: false }))
const list = vi.hoisted(() => ({
  rows: [] as unknown[],
  loading: false,
  error: null as string | null,
}))
const showHistory = vi.hoisted(() => vi.fn())

vi.mock('@/core/permissions/permissionChecker', () => ({ hasModuleAccess: () => true }))
vi.mock('@/shared/composables/useModulePermissions', async () => {
  const { computed } = await import('vue')
  return {
    useModulePermissions: () => ({
      canCreate: computed(() => perms.canCreate),
      canRead: computed(() => perms.canRead),
      canUpdate: computed(() => false),
      canDelete: computed(() => false),
    }),
  }
})
vi.mock('../composables/useRequestTypes', () => ({
  useRequestTypes: () => ({
    rows: ref(list.rows),
    loading: ref(list.loading),
    loadError: ref(list.error),
    totalRecords: ref(list.rows.length),
    pageSize: ref(10),
    onLazyLoad: vi.fn(),
    reload: vi.fn(),
  }),
}))
vi.mock('../composables/useRequestTypeActions', () => ({
  useRequestTypeActions: () => ({
    saving: ref(false),
    saveError: ref(null),
    save: vi.fn(),
    remove: vi.fn(),
  }),
}))
vi.mock('../composables/useRequestTypeHistory', () => ({
  useRequestTypeHistory: () => ({
    historyDrawerVisible: ref(false),
    historyData: ref([]),
    loading: ref(false),
    error: ref(null),
    historySubject: ref(null),
    showHistory,
  }),
}))

const stubs = {
  PageLayout: { template: '<div><slot /></div>' },
  AppToast: true,
  AppDialog: true,
  ConfirmDialog: true,
  HistoryDrawer: { name: 'HistoryDrawer', template: '<div data-testid="drawer" />' },
  BaseTable: {
    name: 'BaseTable',
    props: ['rows'],
    template: '<div><slot v-if="rows.length" name="actions" :row="rows[0]" /></div>',
  },
  RecordActionMenu: {
    name: 'RecordActionMenu',
    props: ['canViewHistory'],
    emits: ['history'],
    template: '<button data-testid="menu" @click="$emit(\'history\')" />',
  },
}

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(perms, { canRead: true, canCreate: false })
  Object.assign(list, {
    rows: [{ id: 1, name: 'Booking', isActive: true, requiresEventLogistics: false }],
    loading: false,
    error: null,
  })
})

describe('RequestTypeListView without request types', () => {
  const state = () => {
    const wrapper = mount(RequestTypeListView, { global: { stubs } })
    return {
      noData: wrapper.find('[data-testid="no-data"]').exists(),
      table: (wrapper.getComponent({ name: 'BaseTable' }).element as HTMLElement).style.display,
      create: wrapper.find('[data-testid="create-request-type"]').exists(),
    }
  }

  it('shows No Data in place of the table and keeps Create', () => {
    perms.canCreate = true
    list.rows = []
    // The table stays mounted, since mounting it is what loads the list
    expect(state()).toEqual({ noData: true, table: 'none', create: true })
  })

  it('shows the table with rows, while loading and after an error', () => {
    const table = { noData: false, table: '', create: false }
    expect(state()).toEqual(table)
    Object.assign(list, { rows: [], loading: true })
    expect(state()).toEqual(table)
    Object.assign(list, { loading: false, error: 'Down' })
    expect(state()).toEqual(table)
  })
})

describe('RequestTypeListView history', () => {
  it('passes READ permission to the action menu and opens history for the row', async () => {
    const wrapper = mount(RequestTypeListView, { global: { stubs } })
    const menu = wrapper.getComponent({ name: 'RecordActionMenu' })
    expect(menu.props('canViewHistory')).toBe(true)
    await menu.trigger('click')
    expect(showHistory).toHaveBeenCalledWith(expect.objectContaining({ id: 1, name: 'Booking' }))
    expect(wrapper.find('[data-testid="drawer"]').exists()).toBe(true)
  })

  it('hides View History without READ permission', () => {
    perms.canRead = false
    const wrapper = mount(RequestTypeListView, { global: { stubs } })
    expect(wrapper.getComponent({ name: 'RecordActionMenu' }).props('canViewHistory')).toBe(false)
  })
})
