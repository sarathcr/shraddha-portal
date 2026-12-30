/* eslint-disable max-lines-per-function */
import { computed, ref, watch, type Ref } from 'vue'
import { approvalApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import { parseWallClock } from '@/shared/utils/dateUtils'
import type { EventFormData, EventType } from '@/modules/events/types/event.types'

export interface ApprovedEventRequestOption {
  id: string
  title: string
  time: string
  startTime?: string
  endTime?: string
  venue: string
  startDate?: string
  endDate?: string
}

interface UseEventFormArgs {
  eventTypes: Ref<EventType[]>
  eventTypeField: Ref<string>
  requestId: Ref<string>
  initialRequestId?: string
  setFieldValue: (field: keyof EventFormData, value: string | Date | null | undefined) => void
  setFieldError: (field: keyof EventFormData, message?: string | string[]) => void
}

const resetRequestDerivedFields = (
  setFieldValue: (field: keyof EventFormData, value: string | Date | null | undefined) => void,
): void => {
  setFieldValue('startTime', '')
  setFieldValue('endTime', '')
  setFieldValue('venue', '')
  setFieldValue('startDate', null)
  setFieldValue('endDate', null)
}

const applyApprovedRequest = (
  nextRequestId: string,
  approvedRequests: ApprovedEventRequestOption[],
  setFieldValue: (field: keyof EventFormData, value: string | Date | null | undefined) => void,
): void => {
  if (!nextRequestId) return

  const selectedRequest = approvedRequests.find((request) => request.id === nextRequestId)
  if (!selectedRequest) return

  setFieldValue('startTime', selectedRequest.startTime ?? selectedRequest.time)
  setFieldValue('endTime', selectedRequest.endTime ?? selectedRequest.time)
  setFieldValue('venue', selectedRequest.venue)
  setFieldValue(
    'startDate',
    parseWallClock(selectedRequest.startDate, selectedRequest.startTime || '00:00'),
  )
  setFieldValue(
    'endDate',
    parseWallClock(selectedRequest.endDate, selectedRequest.endTime || '00:00'),
  )
}

const stringValue = (record: Record<string, unknown>, ...keys: string[]): string => {
  for (const key of keys) {
    const value = record[key]
    if (value !== undefined && value !== null && String(value).trim()) return String(value).trim()
  }
  return ''
}

const extractApprovedRequests = (payload: unknown): Record<string, unknown>[] => {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[]
  if (!payload || typeof payload !== 'object') return []
  const record = payload as Record<string, unknown>
  for (const key of ['data', 'items', 'approvedRequests', 'requests']) {
    if (Array.isArray(record[key])) return record[key] as Record<string, unknown>[]
  }
  return []
}

const normalizeApprovedRequest = (input: unknown): ApprovedEventRequestOption | null => {
  if (!input || typeof input !== 'object') return null
  const record = input as Record<string, unknown>
  const id = stringValue(record, 'id', 'Id', 'requestId', 'RequestId')
  const title = stringValue(record, 'title', 'Title', 'requestTitle', 'RequestTitle')
  if (!id) return null
  const startTime = stringValue(record, 'startTime', 'StartTime')
  const endTime = stringValue(record, 'endTime', 'EndTime')
  return {
    id,
    title: title || `Request ${id}`,
    time: startTime,
    startTime,
    endTime,
    venue: stringValue(record, 'venue', 'Venue'),
    startDate: stringValue(record, 'startDate', 'StartDate'),
    endDate: stringValue(record, 'endDate', 'EndDate'),
  }
}

const createApprovedRequestLoader = (
  setFieldValue: (field: keyof EventFormData, value: string | Date | null | undefined) => void,
  initialRequestId = '',
) => {
  const approvedRequests = ref<ApprovedEventRequestOption[]>([])
  const approvedRequestsLoading = ref(false)
  const approvedRequestsError = ref<string | null>(null)

  const loadApprovedRequests = async (): Promise<void> => {
    approvedRequestsLoading.value = true
    approvedRequestsError.value = null
    try {
      const response = await approvalApi.get<ApiResponse<unknown>>('/requests/approved-events')
      if (!response.data.succeeded) {
        throw new Error(response.data.message || 'Failed to load approved requests.')
      }
      approvedRequests.value = extractApprovedRequests(response.data)
        .map(normalizeApprovedRequest)
        .filter((request): request is ApprovedEventRequestOption => request !== null)

      if (initialRequestId) {
        const initialAvailable = approvedRequests.value.some(
          (request) => request.id === String(initialRequestId),
        )
        if (!initialAvailable) {
          approvedRequests.value = [
            {
              id: String(initialRequestId),
              title: `Request ${initialRequestId}`,
              time: '',
              venue: '',
            },
            ...approvedRequests.value,
          ]
        }
        setFieldValue('requestId', String(initialRequestId))
      }
    } catch (error) {
      approvedRequests.value = []
      approvedRequestsError.value =
        error instanceof Error ? error.message : 'Failed to load approved requests.'
    } finally {
      approvedRequestsLoading.value = false
    }
  }

  return { approvedRequests, approvedRequestsLoading, approvedRequestsError, loadApprovedRequests }
}

const createEventTypeChangeHandler =
  (
    eventTypes: Ref<EventType[]>,
    setFieldValue: (field: keyof EventFormData, value: string | Date | null | undefined) => void,
    setFieldError: (field: keyof EventFormData, message?: string | string[]) => void,
  ) =>
  (nextEventTypeId: string): void => {
    const selectedEventTypeMeta =
      eventTypes.value.find((eventType) => eventType.id === nextEventTypeId) ?? null

    setFieldValue('requestId', '')
    resetRequestDerivedFields(setFieldValue)
    setFieldError('requestId', undefined)
    if (!selectedEventTypeMeta) setFieldValue('requestId', '')
  }

export function useEventForm({
  eventTypes,
  eventTypeField,
  requestId,
  initialRequestId,
  setFieldValue,
  setFieldError,
}: UseEventFormArgs) {
  const { approvedRequests, approvedRequestsLoading, approvedRequestsError, loadApprovedRequests } =
    createApprovedRequestLoader(setFieldValue, initialRequestId)

  const selectedEventType = computed(
    () => eventTypes.value.find((eventType) => eventType.id === eventTypeField.value) ?? null,
  )

  const isCustomEventType = computed(() => selectedEventType.value?.isCustom === true)
  const isRequestBackedEventType = computed(
    () => Boolean(eventTypeField.value) && isCustomEventType.value,
  )
  const requestDerivedFieldsLocked = computed(
    () => isRequestBackedEventType.value && Boolean(requestId.value),
  )

  const handleEventTypeChange = createEventTypeChangeHandler(
    eventTypes,
    setFieldValue,
    setFieldError,
  )

  watch(
    isRequestBackedEventType,
    (isRequestBacked) => {
      if (isRequestBacked) {
        void loadApprovedRequests()
      } else {
        approvedRequests.value = []
        approvedRequestsError.value = null
        setFieldValue('requestId', '')
      }
    },
    { immediate: true },
  )

  return {
    approvedRequests,
    approvedRequestsLoading,
    approvedRequestsError,
    loadApprovedRequests,
    selectedEventType,
    isCustomEventType,
    isRequestBackedEventType,
    requestDerivedFieldsLocked,
    applyApprovedRequest: (nextRequestId: string) =>
      applyApprovedRequest(nextRequestId, approvedRequests.value, setFieldValue),
    handleEventTypeChange,
  }
}
