import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import EventTypeListView from './EventTypeListView.vue'

const composable = vi.hoisted(() => ({
  fetchInitialData: vi.fn(),
  deleteEventType: vi.fn(),
  onLazyLoad: vi.fn(),
  showHistory: vi.fn(),
}))

vi.mock('../composables/useEventType', () => ({
  useEventType: () => ({
    isLoading: ref(false),
    columns: [
      { label: 'Name', key: 'eventTypeName' },
      { label: 'Description', key: 'description' },
      { label: 'Event Creation', key: 'isCustom' },
    ],
    eventTypes: ref([
      { id: 'event-type-1', eventTypeName: 'Training', description: '', isCustom: true },
    ]),
    fetchInitialData: composable.fetchInitialData,
    deleteEventType: composable.deleteEventType,
    totalRecords: ref(21),
    pageNumber: ref(1),
    pageSize: ref(20),
    onLazyLoad: composable.onLazyLoad,
  }),
}))

vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({
    canCreate: true,
    canUpdate: true,
    canDelete: true,
    canRead: true,
  }),
}))

vi.mock('../composables/useEventTypeHistory', () => ({
  useEventTypeHistory: () => ({
    historyDrawerVisible: ref(false),
    historyData: ref([]),
    loading: ref(false),
    error: ref(null),
    historySubject: ref(null),
    showHistory: composable.showHistory,
  }),
}))

beforeEach(() => vi.clearAllMocks())

describe('EventTypeListView', () => {
  it('renders the heading, table, and standard table paginator', () => {
    const wrapper = mount(EventTypeListView, {
      global: {
        stubs: {
          PageLayout: {
            props: ['title'],
            template: '<section><h1>{{ title }}</h1><slot /></section>',
          },
          AppToast: true,
          AppConfirmPopup: true,
          AppDialog: true,
          ConfirmDialog: true,
          HistoryDrawer: true,
          BaseTable: {
            props: ['rows', 'columns', 'paginator'],
            template:
              '<div class="event-type-table" :data-paginator="paginator"><slot name="table-header" /></div>',
          },
          AppButton: { props: ['label'], template: '<button>{{ label }}</button>' },
          RecordActionMenu: true,
          EventTypeForm: true,
          TableSearch: true,
        },
      },
    })

    expect(wrapper.text()).toContain('Event Types')
    expect(wrapper.find('.event-type-table').exists()).toBe(true)
    expect(wrapper.find('.event-type-table').attributes('data-paginator')).toBe('true')
    expect(wrapper.text()).toContain('New Event Type')
    expect(wrapper.findComponent({ name: 'TableSearch' }).exists()).toBe(false)
  })
})
