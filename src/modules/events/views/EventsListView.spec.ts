import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EventsListView from './EventsListView.vue'

const canCreate = ref(true)
const canCreateEvent = ref(false)
const selectedCommittee = ref<null | { id: string; name: string; isActive: boolean }>({
  id: 'committee-2',
  name: 'Seva Coordination',
  isActive: false,
})
const viewMode = ref<'table' | 'card'>('table')
const filteredEvents = ref<Record<string, unknown>[]>([])
const totalRecords = ref(0)
const pageNumber = ref(1)
const goToPage = vi.fn()
const committees = ref([{ id: 'committee-2', name: 'Seva Coordination', isActive: false }])
const committeesLoading = ref(false)
const eventsLoading = ref(false)

vi.mock('../composables/useEventsListView', () => ({
  useEventsListView: () => ({
    canCreate,
    canUpdate: true,
    canDelete: true,
    canCreateEvent,
    selectedCommittee,
    eventTypeName: 'All Events',
    eventTypeId: '',
    eventFormDialogVisible: ref(false),
    deleteDialogVisible: ref(false),
    formMode: ref('create'),
    eventFormRef: ref(null),
    selectedEvent: ref(null),
    eventToDelete: ref(null),
    selectedCommitteeId: ref('committee-2'),
    committees,
    committeesLoading,
    openCreateEventDialog: vi.fn(),
    onStatusTabChange: vi.fn(),
    handleEventSubmit: vi.fn(),
    navigateToDetail: vi.fn(),
    handleDeleteConfirmation: vi.fn(),
    onDeleteEvent: vi.fn(),
    handleCommitteeChange: vi.fn(),
    handleCardDelete: vi.fn(),
    loading: eventsLoading,
    error: ref(null),
    totalRecords,
    pageSize: ref(10),
    pageNumber,
    goToPage,
    tableKey: ref(0),
    onLazyLoad: vi.fn(),
    retry: vi.fn(),
    searchQuery: ref(''),
    applySearch: vi.fn(),
    selectedStatus: ref('All'),
    viewMode,
    statusTabs: [{ value: 'All', label: 'All' }],
    columns: [],
    tableRows: ref([]),
    filteredEvents,
    handleEditEvent: vi.fn(),
    handleCardEdit: vi.fn(),
    triggerEventFormSubmit: vi.fn(),
    advancedFilterFields: ref([
      { key: 'name', type: 'text', label: 'Name' },
      { key: 'startDateTime', type: 'datetime', label: 'Start Date & Time' },
      { key: 'endDateTime', type: 'datetime', label: 'End Date & Time' },
    ]),
    advancedFilterValues: ref({}),
    advancedFilterVisible: ref(false),
    applyAdvancedFilters: vi.fn(),
  }),
}))

beforeEach(() => {
  canCreate.value = true
  canCreateEvent.value = false
  selectedCommittee.value = { id: 'committee-2', name: 'Seva Coordination', isActive: false }
  committees.value = [selectedCommittee.value]
  viewMode.value = 'table'
  filteredEvents.value = []
  totalRecords.value = 0
  pageNumber.value = 1
  goToPage.mockReset()
  committeesLoading.value = false
  eventsLoading.value = false
})

const mountView = () =>
  mount(EventsListView, {
    global: {
      stubs: {
        PageLayout: { template: '<main><slot name="actions" /><slot /></main>' },
        AppToast: true,
        AppConfirmPopup: true,
        ConfirmDialog: true,
        AppTabs: { template: '<div><slot /></div>' },
        AppTabList: true,
        TableSearch: true,
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppSelect: { template: '<div />' },
        ViewModeToggle: true,
        AdvancedFilterButton: {
          template: '<button data-testid="advanced-filter-button">Filters</button>',
        },
        AdvancedFilter: { template: '<div data-testid="advanced-filter" />' },
        AppButton: {
          props: ['label', 'disabled'],
          template: '<button :disabled="disabled">{{ label }}</button>',
        },
        ListErrorState: true,
        BaseTable: true,
        EventCard: true,
        EventListDialog: true,
        AppCardGrid: { template: '<div data-testid="app-card-grid"><slot /></div>' },
        AppCard: {
          template:
            '<article data-testid="app-card"><slot name="header" /><slot name="actions" /></article>',
        },
      },
    },
  })

describe('event list advanced filter', () => {
  it('renders the advanced filter controls', () => {
    filteredEvents.value = [{ id: 'event-1', name: 'Annual Gathering', status: 'Scheduled' }]
    const wrapper = mountView()
    expect(wrapper.find('[data-testid="advanced-filter-button"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="advanced-filter"]').exists()).toBe(true)
  })
})

describe('toolbar without events', () => {
  const toolbar = (wrapper: ReturnType<typeof mountView>) => ({
    search: wrapper.find('table-search-stub').exists(),
    filters: wrapper.find('[data-testid="advanced-filter-button"]').exists(),
    tabsDisabled: wrapper.findComponent({ name: 'AppTabList' }).props('disabled'),
    toggleDisabled: wrapper.findComponent({ name: 'ViewModeToggle' }).props('disabled'),
  })

  it('hides search and filters and disables the tabs and toggle until events load', async () => {
    eventsLoading.value = true
    const wrapper = mountView()
    const off = { search: false, filters: false, tabsDisabled: true, toggleDisabled: true }
    expect(toolbar(wrapper)).toEqual(off)
    eventsLoading.value = false
    await nextTick()
    expect(toolbar(wrapper)).toEqual(off)
    filteredEvents.value = [{ id: 'event-1', name: 'Annual Gathering', status: 'Scheduled' }]
    await nextTick()
    expect(toolbar(wrapper)).toEqual({
      search: true,
      filters: true,
      tabsDisabled: false,
      toggleDisabled: false,
    })
  })
})

describe('inactive committee event actions', () => {
  it('shows the notice and disables Create Event for an inactive committee', () => {
    const wrapper = mountView()
    expect(wrapper.text()).toContain('Events cannot be created for an inactive committee.')
    const createButton = wrapper.find('[data-testid="create-event-btn"]')
    expect(createButton.attributes('disabled')).toBeDefined()
  })

  it('removes the notice and enables Create Event when status becomes active', async () => {
    const wrapper = mountView()
    canCreateEvent.value = true
    selectedCommittee.value = { id: 'committee-1', name: 'Adhyayan Committee', isActive: true }
    committees.value = [selectedCommittee.value]
    await nextTick()

    expect(wrapper.text()).not.toContain('Events cannot be created for an inactive committee.')
    const createButton = wrapper.find('[data-testid="create-event-btn"]')
    expect(createButton.attributes('disabled')).toBeUndefined()
  })

  it('hides the inactive committee notice when the user cannot create events', () => {
    canCreate.value = false
    const wrapper = mountView()

    expect(wrapper.find('[data-testid="create-event-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="inactive-committee-note"]').exists()).toBe(false)
  })

  it('shows an active committee disclaimer and disables Create Event when no committees exist', async () => {
    committees.value = []
    selectedCommittee.value = null
    canCreateEvent.value = false
    const wrapper = mountView()
    await nextTick()

    expect(wrapper.find('[data-testid="no-active-committee-note"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('An active committee is required to create an event.')
    expect(wrapper.find('[data-testid="create-event-btn"]').attributes('disabled')).toBeDefined()
  })
})

describe('committee loading notices', () => {
  it('does not show committee notices while committee or event data is loading', async () => {
    committees.value = []
    selectedCommittee.value = null
    committeesLoading.value = true
    eventsLoading.value = true

    const wrapper = mountView()
    await nextTick()

    expect(wrapper.find('[data-testid="no-active-committee-note"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="inactive-committee-note"]').exists()).toBe(false)

    committeesLoading.value = false
    await nextTick()
    expect(wrapper.find('[data-testid="no-active-committee-note"]').exists()).toBe(false)

    eventsLoading.value = false
    await nextTick()
    expect(wrapper.find('[data-testid="no-active-committee-note"]').exists()).toBe(true)
  })
})

describe('event card image-first layout', () => {
  it('renders uploaded and fallback media with status badges and card lifecycle actions', async () => {
    viewMode.value = 'card'
    filteredEvents.value = [
      {
        id: 'event-1',
        name: 'Annual Gathering',
        description: 'Community event',
        committeeId: 'committee-1',
        eventTypeId: 'type-1',
        startDate: '15/08/2026',
        startTime: '09:30',
        endDate: '16/08/2026',
        endTime: '11:00',
        venue: 'Shraddha Hall',
        status: 'Scheduled',
        imageUrl: '/annual-gathering.jpg',
      },
      {
        id: 'event-2',
        name: 'Community Workshop',
        description: 'Training',
        committeeId: 'committee-1',
        eventTypeId: 'type-1',
        startDate: '17/08/2026',
        startTime: '10:00',
        endDate: '',
        status: 'Pending',
      },
    ]

    const wrapper = mountView()
    await nextTick()

    expect(wrapper.find('[data-testid="event-card-media-event-1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="event-card-image-event-1"]').attributes('src')).toBe(
      '/annual-gathering.jpg',
    )
    await wrapper.find('[data-testid="event-card-image-event-1"]').trigger('error')
    expect(wrapper.find('[data-testid="event-card-banner-default-event-1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="event-card-status-event-1"]').text()).toBe('Scheduled')
    expect(wrapper.find('[data-testid="event-card-banner-default-event-2"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="event-card-status-event-2"]').text()).toBe('Pending')
    expect(wrapper.find('[data-testid="actions-event-card-event-1"]').exists()).toBe(true)
  })

  it('renders card pagination and navigates to the next page', async () => {
    viewMode.value = 'card'
    filteredEvents.value = [{ id: 'event-1', name: 'Annual Gathering', status: 'Scheduled' }]
    totalRecords.value = 25

    const wrapper = mountView()
    await nextTick()

    expect(wrapper.find('[data-testid="event-card-pagination"]').exists()).toBe(true)
    await wrapper.find('[data-testid="event-card-next-page"]').trigger('click')
    expect(goToPage).toHaveBeenCalledWith(2)
  })
})

describe('event creation permissions', () => {
  it('hides create-only notices and guidance without CREATE permission', async () => {
    canCreate.value = false
    const wrapper = mountView()
    await nextTick()

    expect(wrapper.find('[data-testid="inactive-committee-note"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="no-active-committee-note"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="create-event-btn"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Create your first event')
  })
})
