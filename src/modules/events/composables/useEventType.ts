import { ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import type { DataTableFilterMeta, DataTableSortMeta } from '@/shared/types/baseTable.types'
import type { ColumnDef } from '@/shared/types/baseTable.model'
import { buildFilterMap } from '@/shared/utils/filterUtils'
import type { EventType } from '@/modules/events/types/eventType.model'
import {
  createEventType,
  editEventType,
  getEventTypes,
  handleDeleteEventType,
  normalizeEventTypeApiError,
} from '../services/eventTypeService'
import type { ApiResponse } from '@/shared/types/index'

type LazyLoadEvent = {
  first: number
  rows: number
  filters: DataTableFilterMeta | undefined
  sortField?: string | ((item: unknown) => string) | null
  sortOrder?: 0 | 1 | -1 | null
  multiSortMeta?: DataTableSortMeta[] | null
}

interface EventTypeState {
  eventTypes: Ref<EventType[]>
  isLoading: Ref<boolean>
  totalRecords: Ref<number>
  pageNumber: Ref<number>
  pageSize: Ref<number>
  editingRows: Ref<EventType[]>
  lastLazyLoadEvent: Ref<LazyLoadEvent | null>
}

const createEventTypeState = (): EventTypeState => ({
  eventTypes: ref<EventType[]>([]),
  isLoading: ref(false),
  totalRecords: ref(0),
  pageNumber: ref(1),
  pageSize: ref(10),
  editingRows: ref<EventType[]>([]),
  lastLazyLoadEvent: ref<LazyLoadEvent | null>(null),
})

const buildLazyLoadPayload = (event: LazyLoadEvent) => {
  const payload = {
    pagination: { pageNumber: event.first / event.rows + 1, pageSize: event.rows },
    multiSortedColumns: [] as { active: string | undefined; direction: string }[],
    filterMap: event.filters ? buildFilterMap(event.filters) : {},
  }

  if (event.sortField) {
    payload.multiSortedColumns.push({
      active: event.sortField as string,
      direction: event.sortOrder === 1 ? 'asc' : 'desc',
    })
  }

  return payload
}

const getValidLazyEvent = (
  event: LazyLoadEvent,
  response: ApiResponse<EventType[]>,
  requestedPage: number,
  rows: number,
): LazyLoadEvent | null => {
  const totalRecords = response.totalRecords ?? 0
  const totalPages = response.totalPages ?? (rows > 0 ? Math.ceil(totalRecords / rows) : 1)
  return totalPages > 0 && requestedPage > totalPages
    ? { ...event, first: (Math.max(1, totalPages) - 1) * rows }
    : null
}

const createLazyLoadHandler = (state: EventTypeState, toast: ReturnType<typeof useAppToast>) => {
  const activeRequests = new Map<string, Promise<void>>()

  const handler = async (event: LazyLoadEvent): Promise<void> => {
    const payload = buildLazyLoadPayload(event)
    const requestKey = JSON.stringify(payload)
    const activeRequest = activeRequests.get(requestKey)
    if (activeRequest) return activeRequest

    state.isLoading.value = true
    state.lastLazyLoadEvent.value = event

    const request = (async () => {
      try {
        const response = await getEventTypes(
          payload.pagination.pageNumber,
          payload.pagination.pageSize,
          payload.multiSortedColumns,
          payload.filterMap,
        )

        if (response?.succeeded) {
          const rows = response.pageSize ?? payload.pagination.pageSize
          const requestedPage = payload.pagination.pageNumber
          const correctedEvent = getValidLazyEvent(event, response, requestedPage, rows)

          if (correctedEvent) {
            await handler(correctedEvent)
            return
          }

          state.eventTypes.value = response.data ?? []
          state.totalRecords.value = response.totalRecords ?? 0
          state.pageNumber.value = response.pageNumber ?? requestedPage
          state.pageSize.value = rows
        } else {
          state.eventTypes.value = []
          state.totalRecords.value = 0
          toast.add({
            severity: 'error',
            summary: 'Error',
            detail: response.message || 'Failed to load Event Type data.',
            life: 3000,
          })
        }
      } catch (error) {
        state.eventTypes.value = []
        state.totalRecords.value = 0
        const detail = normalizeEventTypeApiError(
          error,
          'An error occurred while fetching Event Types.',
        )
        toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      } finally {
        state.isLoading.value = false
      }
    })()

    activeRequests.set(requestKey, request)
    void request.finally(() => {
      activeRequests.delete(requestKey)
    })

    return request
  }

  return handler
}

const createAddHandler =
  (
    state: EventTypeState,
    toast: ReturnType<typeof useAppToast>,
    onLazyLoad: (event: LazyLoadEvent) => Promise<void>,
  ) =>
  async (eventTypeItem: EventType): Promise<boolean> => {
    try {
      await createEventType(eventTypeItem)
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Event type created successfully.',
        life: 3000,
      })
      if (state.lastLazyLoadEvent.value) await onLazyLoad(state.lastLazyLoadEvent.value)
      return true
    } catch (error) {
      const detail = normalizeEventTypeApiError(error, 'Failed to create event type.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      return false
    }
  }

const createEditHandler =
  (
    state: EventTypeState,
    toast: ReturnType<typeof useAppToast>,
    onLazyLoad: (event: LazyLoadEvent) => Promise<void>,
  ) =>
  async (eventTypePayload: EventType): Promise<boolean> => {
    try {
      if (!eventTypePayload.id) throw new Error('EventType ID missing for edit')
      const updated = await editEventType(eventTypePayload.id, eventTypePayload)
      const index = state.eventTypes.value.findIndex((item) => item.id === updated.id)
      if (index !== -1) state.eventTypes.value[index] = updated
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'EventType updated successfully.',
        life: 3000,
      })
      if (state.lastLazyLoadEvent.value) await onLazyLoad(state.lastLazyLoadEvent.value)
      return true
    } catch (error: unknown) {
      const detail = normalizeEventTypeApiError(error, 'Failed to update event type.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      return false
    }
  }

const createDeleteHandler =
  (
    state: EventTypeState,
    toast: ReturnType<typeof useAppToast>,
    onLazyLoad: (event: LazyLoadEvent) => Promise<void>,
  ) =>
  async (eventTypeItem: EventType): Promise<boolean> => {
    try {
      const { success, message } = await handleDeleteEventType(eventTypeItem.id)
      if (!success) throw new Error(message || 'Failed to delete event type.')
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: message || 'Event type deleted successfully.',
        life: 3000,
      })
      if (state.lastLazyLoadEvent.value) await onLazyLoad(state.lastLazyLoadEvent.value)
      return true
    } catch (error) {
      const detail = normalizeEventTypeApiError(error, 'Failed to delete Event Type.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      return false
    }
  }

const EVENT_TYPE_COLUMNS: ColumnDef[] = [
  { label: 'Name', key: 'eventTypeName', sortable: true },
  { label: 'Description', key: 'description', sortable: true },
  { label: 'Event Creation', key: 'isCustom', sortable: false },
]

const createFetchInitialData =
  (state: EventTypeState, onLazyLoad: (event: LazyLoadEvent) => Promise<void>) =>
  async (): Promise<void> => {
    if (state.lastLazyLoadEvent.value) {
      await onLazyLoad(state.lastLazyLoadEvent.value)
      return
    }
    await onLazyLoad({ first: 0, rows: state.pageSize.value, filters: undefined })
  }

export const useEventType = (): {
  eventTypes: Ref<EventType[]>
  columns: ColumnDef[]
  isLoading: Ref<boolean>
  totalRecords: Ref<number>
  pageNumber: Ref<number>
  pageSize: Ref<number>
  editingRows: Ref<EventType[]>
  fetchInitialData: () => Promise<void>
  onLazyLoad: (event: LazyLoadEvent) => Promise<void>
  deleteEventType: (payload: EventType) => Promise<boolean>
  handleeditEventType: (payload: EventType) => Promise<boolean>
  addEventType: (payload: EventType) => Promise<boolean>
} => {
  const toast = useAppToast()
  const state = createEventTypeState()
  const onLazyLoad = createLazyLoadHandler(state, toast)

  const fetchInitialData = createFetchInitialData(state, onLazyLoad)

  const addEventType = createAddHandler(state, toast, onLazyLoad)
  const handleeditEventType = createEditHandler(state, toast, onLazyLoad)
  const deleteEventType = createDeleteHandler(state, toast, onLazyLoad)

  return {
    eventTypes: state.eventTypes,
    columns: EVENT_TYPE_COLUMNS,
    isLoading: state.isLoading,
    totalRecords: state.totalRecords,
    pageNumber: state.pageNumber,
    pageSize: state.pageSize,
    editingRows: state.editingRows,
    fetchInitialData,
    onLazyLoad,
    deleteEventType,
    addEventType,
    handleeditEventType,
  }
}
