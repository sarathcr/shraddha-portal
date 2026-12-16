import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import RequestTypeListView from '../views/RequestTypeListView.vue'

const perms = vi.hoisted(() => ({ canRead: true }))
const showHistory = vi.hoisted(() => vi.fn())

vi.mock('@/core/permissions/permissionChecker', () => ({ hasModuleAccess: () => true }))
vi.mock('@/shared/composables/useModulePermissions', async () => {
  const { computed } = await import('vue')
  return {
    useModulePermissions: () => ({
      canCreate: computed(() => false),
      canRead: computed(() => perms.canRead),
      canUpdate: computed(() => false),
      canDelete: computed(() => false),
    }),
  }
})
vi.mock('../composables/useRequestTypes', () => ({
  useRequestTypes: () => ({
    rows: ref([{ id: 1, name: 'Booking', isActive: true, requiresEventLogistics: false }]),
    loading: ref(false),
    loadError: ref(null),
    totalRecords: ref(1),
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
    props: ['rows'],
    template: '<div><slot name="actions" :row="rows[0]" /></div>',
  },
  RecordActionMenu: {
    name: 'RecordActionMenu',
    props: ['canViewHistory'],
    emits: ['history'],
    template: '<button data-testid="menu" @click="$emit(\'history\')" />',
  },
}

describe('RequestTypeListView history', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    perms.canRead = true
  })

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
