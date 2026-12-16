import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { ref } from 'vue'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import EventDetailView from './EventDetailView.vue'

// ── Hoisted mocks (must come before vi.mock calls) ───────────────────────────

const push = vi.hoisted(() => vi.fn())
const mockGetEventById = vi.hoisted(() => vi.fn())
const mockDeleteEvent = vi.hoisted(() => vi.fn())
const mockLoadHistory = vi.hoisted(() => vi.fn())
const mockApiGet = vi.hoisted(() => vi.fn())

// ── Shared mock data ─────────────────────────────────────────────────────────

const MOCK_EVENT = {
  id: 'event-1',
  name: 'Annual Gathering',
  description: '<p>Community event</p>',
  committeeId: 'committee-1',
  committeeName: 'Adhyayan Committee',
  eventTypeId: 'type-1',
  eventTypeName: 'Community',
  requestId: 'request-1',
  requestName: 'Annual Health Camp Request',
  startDate: '2026-08-15T09:30:00Z',
  endDate: '2026-08-16T11:00:00Z',
  startTime: '09:30',
  endTime: '11:00',
  venue: 'Shraddha Hall',
  status: 'Scheduled',
}

const MOCK_HISTORY = [
  {
    id: 'h-3',
    action: 'StatusChanged',
    user: 'Nisha Rao',
    date: '2026-11-26T10:30:00.000Z',
    changes: [{ field: 'Status', oldValue: 'Pending', newValue: 'Scheduled' }],
  },
  {
    id: 'h-2',
    action: 'Updated',
    user: 'Nisha Rao',
    date: '2026-11-25T15:15:00.000Z',
    changes: [
      { field: 'Venue', oldValue: 'Community Hall', newValue: 'Shraddha Hall' },
      { field: 'End Date & Time', oldValue: null, newValue: '16-08-2026, 11:00 am' },
    ],
  },
  {
    id: 'h-1',
    action: 'Created',
    user: 'Nisha Rao',
    date: '2026-11-20T09:00:00.000Z',
    changes: [],
  },
]

// Reactive refs used by the useHistory mock
const historyData = ref(MOCK_HISTORY)
const historyLoading = ref(false)
const historyError = ref<string | null>(null)
const historyDrawerVisible = ref(false)

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'event-1' } }),
  useRouter: () => ({ push }),
}))

vi.mock('@/modules/events/services/event.services', () => ({
  getEventById: mockGetEventById,
  deleteEvent: mockDeleteEvent,
  getEventGallery: vi.fn(async () => ({ succeeded: true, data: [] })),
  uploadEventGallery: vi.fn(async () => ({ succeeded: true, data: [] })),
  deleteEventGalleryImages: vi.fn(async () => ({ succeeded: true, data: [] })),
  getCommitteeList: vi.fn(async () => [
    { id: 'committee-1', name: 'Adhyayan Committee', year: '2026-2027', isActive: true },
  ]),
}))

vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({ canUpdate: true, canDelete: true }),
}))

vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyData,
    loading: historyLoading,
    error: historyError,
    loadHistory: mockLoadHistory,
    historyDrawerVisible,
  }),
}))

vi.mock('@/shared/constants', () => ({
  approvalApi: {
    get: mockApiGet,
  },
}))

// ── Mount helper ─────────────────────────────────────────────────────────────

const mountView = (): VueWrapper =>
  mount(EventDetailView, {
    global: {
      stubs: {
        PageLayout: { template: '<main><slot name="actions" /><slot /></main>' },
        AppTabs: {
          props: ['value'],
          emits: ['update:value'],
          template:
            '<div><button data-testid="select-gallery-tab" @click="$emit(\'update:value\', \'gallery\')">Gallery</button><slot /></div>',
        },
        AppTabList: {
          props: ['tabs'],
          template: '<nav><span v-for="tab in tabs" :key="tab.value">{{ tab.title }}</span></nav>',
        },
        AppTabPanels: { template: '<div><slot /></div>' },
        AppTabPanel: {
          props: ['value'],
          template: '<section><slot /></section>',
        },
        SectionCard: {
          template: '<section><slot name="actions" /><slot /></section>',
        },
        AppButton: {
          props: ['label', 'loading'],
          template: '<button>{{ label }}</button>',
        },
        AppBadge: { props: ['value'], template: '<span>{{ value }}</span>' },
        AppAlert: { template: '<div v-bind="$attrs"><slot /><slot name="actions" /></div>' },
        DetailViewSkeleton: { template: '<div v-bind="$attrs"></div>', inheritAttrs: false },
        ConfirmDialog: {
          props: ['visible', 'message', 'loading'],
          emits: ['confirm', 'update:visible'],
          template:
            '<div v-if="visible" role="dialog"><span>{{ message }}</span><button data-testid="confirm-delete" @click="$emit(\'confirm\')">Delete</button></div>',
        },
        HistoryTimeline: {
          props: ['entries'],
          template:
            '<ul data-testid="event-history"><li v-for="e in entries" :key="e.id">{{ e.action }} by {{ e.user }}</li></ul>',
        },
        NoData: {
          props: ['title', 'description'],
          template: '<div data-testid="no-data">{{ title }}: {{ description }}<slot /></div>',
        },
        RichTextContent: {
          props: ['content'],
          template: '<div>{{ content }}</div>',
        },
        AppCheckbox: true,
        AppDialog: { template: '<div><slot /></div>' },
        EventGalleryPanel: { template: '<div data-testid="gallery-panel" />' },
      },
    },
  })

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('EventDetailView', () => {
  beforeEach(() => {
    push.mockReset()
    mockGetEventById.mockReset()
    mockDeleteEvent.mockReset()
    mockLoadHistory.mockReset()
    mockApiGet.mockReset()
    mockApiGet.mockResolvedValue({
      data: {
        succeeded: true,
        data: [{ id: 'request-1', title: 'Annual Health Camp Request' }],
      },
    })
    historyData.value = MOCK_HISTORY
    historyLoading.value = false
    historyError.value = null
    historyDrawerVisible.value = false
    mockGetEventById.mockResolvedValue({ succeeded: true, data: { ...MOCK_EVENT } })
    mockDeleteEvent.mockResolvedValue({ succeeded: true, data: { id: 'event-1' } })
    mockLoadHistory.mockResolvedValue(undefined)
  })

  // ── Header: identity, status, no top-level edit ──────────────────────────

  it('renders Event Name in the header', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-detail-title"]').text()).toContain('Annual Gathering')
  })

  it('renders Status badge in the header', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-detail-status"]').text()).toBe('Scheduled')
  })

  it('provides Delete action in the banner', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="delete-event-btn"]').exists()).toBe(true)
  })

  it('provides labeled Edit and Delete title-row actions', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="edit-event-btn"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="delete-event-btn"]').exists()).toBe(true)
  })

  it('does not render any action in the banner', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="edit-event-banner-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="delete-event-banner-btn"]').exists()).toBe(false)
  })

  // ── Overview: metadata only, without banner duplication ──────────────────

  it('shows the committee year, not its id, in the Overview', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('2026-2027')
    expect(wrapper.text()).not.toContain('committee-1')
  })

  it('shows only read-only Overview metadata', async () => {
    const wrapper = mountView()
    await flushPromises()

    const overviewLabels = wrapper.findAll('h3').map((label) => label.text())

    expect(wrapper.text()).toContain('Overview')
    expect(overviewLabels).toContain('Event Type')
    expect(overviewLabels).toContain('Committee')
    expect(overviewLabels).toContain('Associated Request')
    expect(overviewLabels).toContain('Description')
    expect(overviewLabels).not.toContain('Event Name')
    expect(overviewLabels).not.toContain('Start Date & Time')
    expect(overviewLabels).not.toContain('End Date & Time')
    expect(overviewLabels).not.toContain('Status')
    expect(overviewLabels).not.toContain('Venue')
    expect(wrapper.find('[data-testid="edit-event-overview-btn"]').exists()).toBe(false)
  })

  it('uses the title-row Edit action as the single Edit entry point', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="edit-event-overview-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="edit-event-banner-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="edit-event-btn"]').exists()).toBe(true)

    await wrapper.find('[data-testid="edit-event-btn"]').trigger('click')
    expect(push).toHaveBeenCalledWith('/events/event-1/edit')
  })

  // ── Loading and error states ─────────────────────────────────────────────

  it('shows a loading skeleton while event data is fetching', async () => {
    mockGetEventById.mockReturnValue(new Promise(() => undefined))
    const wrapper = mountView()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(wrapper.find('[data-testid="event-detail-loading"]').exists()).toBe(true)
  })

  it('shows error alert when event retrieval fails (api error)', async () => {
    mockGetEventById.mockResolvedValue({
      succeeded: false,
      message: 'Event not found.',
      data: null,
    })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-detail-error"]').exists()).toBe(true)
  })

  it('shows error alert when event retrieval throws', async () => {
    mockGetEventById.mockRejectedValue(new Error('Network error'))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-detail-error"]').exists()).toBe(true)
  })

  // ── Delete event ─────────────────────────────────────────────────────────

  it('shows a confirmation dialog before deleting the event', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="delete-event-btn"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(mockDeleteEvent).not.toHaveBeenCalled()
  })

  it('deletes the event and navigates back after confirmation', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="delete-event-btn"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-testid="confirm-delete"]').trigger('click')
    await flushPromises()
    expect(mockDeleteEvent).toHaveBeenCalledWith('event-1')
    expect(push).toHaveBeenCalledWith('/events')
  })

  // ── History tab ──────────────────────────────────────────────────────────

  it('renders the History timeline when history data is available', async () => {
    historyData.value = MOCK_HISTORY
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-history"]').exists()).toBe(true)
  })

  it('displays history entries with action and performer', async () => {
    historyData.value = MOCK_HISTORY
    const wrapper = mountView()
    await flushPromises()
    const timeline = wrapper.find('[data-testid="event-history"]')
    expect(timeline.text()).toContain('StatusChanged by Nisha Rao')
    expect(timeline.text()).toContain('Updated by Nisha Rao')
    expect(timeline.text()).toContain('Created by Nisha Rao')
  })

  it('renders History loading skeleton while history is loading', async () => {
    historyLoading.value = true
    historyData.value = []
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-history-loading"]').exists()).toBe(true)
  })

  it('renders History error alert when history fails', async () => {
    historyLoading.value = false
    historyData.value = []
    historyError.value = 'History unavailable.'
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-history-error"]').exists()).toBe(true)
  })

  it('renders History empty state when no history entries exist', async () => {
    historyData.value = []
    historyLoading.value = false
    historyError.value = null
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-history-empty"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('No history yet')
  })

  it('renders tabs for Overview, History and Gallery', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('Overview')
    expect(wrapper.text()).toContain('History')
    expect(wrapper.text()).toContain('Gallery')
  })

  // ── Gallery panel integration ─────────────────────────────────────────────

  it('loads the EventGalleryPanel only after Gallery is selected', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="gallery-panel"]').exists()).toBe(false)

    await wrapper.find('[data-testid="select-gallery-tab"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="gallery-panel"]').exists()).toBe(true)
  })

  it('renders a full-width banner and omits Event ID', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-detail-banner"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Event ID: event-1')
  })

  it('hides the associated request field when the event has no request', async () => {
    mockGetEventById.mockResolvedValue({
      succeeded: true,
      data: { ...MOCK_EVENT, requestId: null, requestName: '' },
    })

    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="event-associated-request-value"]').exists()).toBe(false)
    expect(mockApiGet).not.toHaveBeenCalled()
  })

  it('maps the approved request title directly from the event detail', async () => {
    mockGetEventById.mockResolvedValue({
      succeeded: true,
      data: { ...MOCK_EVENT, requestName: 'Annual Health Camp Request', requestId: 'request-1' },
    })

    const wrapper = mountView()
    await flushPromises()

    expect(mockApiGet).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Annual Health Camp Request')
    expect(wrapper.text()).not.toContain('request-1')
  })
})
