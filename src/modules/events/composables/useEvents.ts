import { computed, ref, watch } from 'vue'
import type { ViewMode } from '@/shared/components'
import type { ApiResponse } from '@/shared/types'
import type { ColumnDef } from '@/shared/types/baseTable.types'
import type { Event, UseEventsReturn } from '@/modules/events/types/event.types'
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'
import {
  ADVANCED_EVENT_FILTER_FIELDS,
  buildAdvancedEventServerFilters,
  matchesAdvancedEventFilters,
} from '@/modules/events/utils/eventListFilters'
import { getEvents } from '@/modules/events/services/event.services'
import { getEventTypes } from '@/modules/events/services/eventTypeService'
import { formatEventDateTime } from '@/shared/utils/dateUtils'
import {
  sortEvents,
  type EventSortDirection,
  type EventSortField,
} from '@/modules/events/utils/eventSorting'

const EVENT_STATUS_TABS: { value: string; title: string; testId: string }[] = [
  { value: 'All', title: 'All', testId: 'filter-status-all' },
  { value: 'Pending', title: 'Pending', testId: 'filter-status-pending' },
  { value: 'Scheduled', title: 'Scheduled', testId: 'filter-status-scheduled' },
  { value: 'Postponed', title: 'Postponed', testId: 'filter-status-postponed' },
  { value: 'Ongoing', title: 'Ongoing', testId: 'filter-status-ongoing' },
  { value: 'Completed', title: 'Completed', testId: 'filter-status-completed' },
  { value: 'Cancelled', title: 'Cancelled', testId: 'filter-status-cancelled' },
]
const READ_ONLY_EVENT_STATUS_TABS = EVENT_STATUS_TABS.filter(
  ({ value }) => !['Pending', 'Postponed', 'Cancelled'].includes(value),
)

const EVENT_COLUMNS: ColumnDef[] = [
  { key: 'name', label: 'Event Name', sortable: true },
  { key: 'startDateTime', label: 'Start Date & Time', sortable: true },
  { key: 'endDateTime', label: 'End Date & Time', sortable: true },
  { key: 'venue', label: 'Venue', sortable: true },
  { key: 'eventTypeName', label: 'Event Type', sortable: true },
  { key: 'status', label: 'Status', sortable: false, type: 'status' },
]

const formatEventRows = (items: Event[]) =>
  items.map((event) => ({
    ...event,
    eventTypeName: event.eventTypeName || event.eventTypeId || '—',
    startDateTime: formatEventDateTime(event.startDate, event.startTime),
    endDateTime: event.endDate ? formatEventDateTime(event.endDate, event.endTime) : '—',
    venue: event.venue?.trim() || 'Venue not specified',
  }))

const resolveEventTypeNames = (items: Event[]): Event[] =>
  items.map((event) => ({
    ...event,
    eventTypeName: event.eventTypeName || event.eventTypeId || '—',
  }))

const buildFilterMap = (
  initialFilters: Record<string, string>,
  appliedSearch: string,
  selectedStatus: 'All' | Event['status'],
): Record<string, string> => {
  const filterMap: Record<string, string> = { ...initialFilters }
  if (appliedSearch.trim()) filterMap.search = appliedSearch.trim()
  if (selectedStatus !== 'All') filterMap.status = selectedStatus
  return filterMap
}

const fetchEventPage = async (
  pageNumber: number,
  pageSize: number,
  initialFilters: Record<string, string>,
  appliedSearch: string,
  selectedStatus: 'All' | Event['status'],
): Promise<{ items: Event[]; total: number; error: string | null }> => {
  try {
    const response: ApiResponse<Event[]> = await getEvents(
      pageNumber,
      pageSize,
      buildFilterMap(initialFilters, appliedSearch, selectedStatus),
    )
    const resolved = resolveEventTypeNames(response.data ?? [])
    return response.succeeded
      ? { items: resolved, total: response.totalRecords ?? resolved.length, error: null }
      : { items: [], total: 0, error: response.message ?? 'Failed to load events' }
  } catch (err: unknown) {
    return {
      items: [],
      total: 0,
      error: err instanceof Error ? err.message : 'Failed to load events',
    }
  }
}

const createListRefs = () => ({
  events: ref<Event[]>([]),
  loading: ref(true),
  error: ref<string | null>(null),
  searchQuery: ref(''),
  appliedSearch: ref(''),
  selectedStatus: ref<'All' | Event['status']>('All'),
  viewMode: ref<ViewMode>('table'),
  pageNumber: ref(1),
  pageSize: ref(10),
  totalRecords: ref(0),
  tableKey: ref(0),
  sortField: ref<EventSortField | undefined>(undefined),
  sortDirection: ref<EventSortDirection>('asc'),
})

const buildEventRequestKey = (
  refs: ReturnType<typeof createListRefs>,
  filters: Record<string, string>,
): string =>
  JSON.stringify({
    pageNumber: refs.pageNumber.value,
    pageSize: refs.pageSize.value,
    search: refs.appliedSearch.value,
    status: refs.selectedStatus.value,
    filters,
  })

// eslint-disable-next-line max-lines-per-function
const createListLoadPage = (
  initialFilters: Record<string, string>,
  refs: ReturnType<typeof createListRefs>,
) => {
  let activeFilters: Record<string, string> = {}
  let latestRequestId = 0
  let inFlightKey = ''
  let inFlightPromise: Promise<void> | null = null

  const loadPage = async (filters?: Record<string, string>): Promise<void> => {
    if (filters) activeFilters = { ...filters }

    const mergedFilters = { ...initialFilters, ...activeFilters }
    const requestKey = buildEventRequestKey(refs, mergedFilters)

    if (inFlightPromise && inFlightKey === requestKey) return inFlightPromise

    const requestId = ++latestRequestId
    inFlightKey = requestKey
    refs.loading.value = true
    refs.error.value = null

    inFlightPromise = (async () => {
      const result = await fetchEventPage(
        refs.pageNumber.value,
        refs.pageSize.value,
        mergedFilters,
        refs.appliedSearch.value,
        refs.selectedStatus.value,
      )
      if (requestId !== latestRequestId) return

      refs.events.value = result.items
      refs.totalRecords.value = result.total
      refs.error.value = result.error

      if (!result.error && result.total > 0) {
        const totalPages = Math.max(1, Math.ceil(result.total / refs.pageSize.value))
        if (refs.pageNumber.value > totalPages) {
          refs.pageNumber.value = totalPages
          refs.tableKey.value++
          inFlightPromise = null
          inFlightKey = ''
          await loadPage()
          return
        }
      }

      refs.loading.value = false
    })().finally(() => {
      if (inFlightKey === requestKey) {
        inFlightPromise = null
        inFlightKey = ''
      }
      if (requestId === latestRequestId) refs.loading.value = false
    })

    return inFlightPromise
  }

  return loadPage
}

const createListActions = (
  loadPage: () => Promise<void>,
  refs: ReturnType<typeof createListRefs>,
) => {
  const resetToFirstPage = async (): Promise<void> => {
    refs.pageNumber.value = 1
    refs.tableKey.value++
    await loadPage()
  }

  const applySearch = (query: string): void => {
    refs.appliedSearch.value = query.trim()
    void resetToFirstPage()
  }

  const goToPage = async (pageNumber: number): Promise<void> => {
    const safePage = Math.max(1, Math.floor(pageNumber))
    if (safePage === refs.pageNumber.value) return
    refs.pageNumber.value = safePage
    await loadPage()
  }

  const onLazyLoad = async (event: {
    first: number
    rows: number
    sortField?: unknown
    sortOrder?: unknown
  }): Promise<void> => {
    if (typeof event.sortField === 'string') {
      const field = event.sortField as EventSortField
      if (['name', 'startDateTime', 'endDateTime', 'eventTypeName', 'venue'].includes(field)) {
        refs.sortField.value = field
        refs.sortDirection.value = event.sortOrder === -1 ? 'desc' : 'asc'
        refs.pageNumber.value = 1
      }
    }
    const nextPage = Math.floor(event.first / event.rows) + 1
    if (nextPage === refs.pageNumber.value && event.rows === refs.pageSize.value) return
    refs.pageNumber.value = nextPage
    refs.pageSize.value = event.rows
    await loadPage()
  }

  return { resetToFirstPage, applySearch, goToPage, onLazyLoad }
}

const createAdvancedEventFilters = () => {
  const values = ref<FilterValues>({})
  const visible = ref(false)
  const loading = ref(false)
  const fields = ref<FilterFieldConfig[]>(
    ADVANCED_EVENT_FILTER_FIELDS.map((field) => ({
      ...field,
      options: field.options ? [...field.options] : undefined,
    })),
  )

  const loadEventTypes = async (): Promise<void> => {
    loading.value = true
    try {
      const response = await getEventTypes(-1, -1)
      const options = (response.data ?? [])
        .map((eventType) => {
          const name = eventType.eventTypeName || eventType.name
          return name ? { label: name, value: name, isCustom: Boolean(eventType.isCustom) } : null
        })
        .filter((option): option is { label: string; value: string; isCustom: boolean } =>
          Boolean(option),
        )
        .filter(
          (option, index, items) =>
            items.findIndex((item) => item.value === option.value) === index,
        )
      fields.value = fields.value.map((field) =>
        field.key === 'eventTypeName' ? { ...field, options } : field,
      )
    } catch {
      // Keep the static select field if Event Types cannot be loaded.
    } finally {
      loading.value = false
    }
  }

  return { values, visible, fields, loading, loadEventTypes }
}

const createEventState = (initialFilters: Record<string, string>, readOnly: boolean) => {
  const refs = createListRefs()
  const loadPage = createListLoadPage(initialFilters, refs)
  const actions = createListActions(loadPage, refs)
  const advancedFilters = createAdvancedEventFilters()

  const filteredEvents = computed(() => {
    const filtered = refs.events.value.filter((event) =>
      matchesAdvancedEventFilters(event, advancedFilters.values.value),
    )
    return refs.sortField.value
      ? sortEvents(filtered, refs.sortField.value, refs.sortDirection.value)
      : filtered
  })

  const applyAdvancedFilters = (values: FilterValues): void => {
    advancedFilters.values.value = values
    refs.pageNumber.value = 1
    refs.tableKey.value++
    void loadPage(buildAdvancedEventServerFilters(values))
  }

  const applySort = (field: EventSortField, direction: EventSortDirection): void => {
    refs.sortField.value = field
    refs.sortDirection.value = direction
  }

  watch(refs.selectedStatus, () => void actions.resetToFirstPage())
  watch(advancedFilters.visible, (isVisible) => {
    if (isVisible) void advancedFilters.loadEventTypes()
  })

  return {
    ...refs,
    ...actions,
    retry: loadPage,
    statusTabs: readOnly ? READ_ONLY_EVENT_STATUS_TABS : EVENT_STATUS_TABS,
    columns: EVENT_COLUMNS,
    filteredEvents,
    tableRows: computed(() => formatEventRows(filteredEvents.value)),
    advancedFilterFields: advancedFilters.fields,
    advancedFilterValues: advancedFilters.values,
    advancedFilterVisible: advancedFilters.visible,
    advancedFilterLoading: advancedFilters.loading,
    applyAdvancedFilters,
    applySort,
  }
}

export function useEvents(
  initialFilters: Record<string, string> = {},
  options: { readOnly?: boolean } = {},
): UseEventsReturn {
  const state = createEventState(initialFilters, options.readOnly === true)
  return {
    ...state,
    totalRecords: computed(() => state.totalRecords.value),
    hasMore: computed(() => state.events.value.length < state.totalRecords.value),
    loadEvents: state.retry,
    loadMore: async () => undefined,
  }
}

export { EVENT_STATUS_TABS }

export const matchesAdvancedFilters = matchesAdvancedEventFilters
