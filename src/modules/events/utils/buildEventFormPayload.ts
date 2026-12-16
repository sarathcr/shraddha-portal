import type {
  EventFormPayload,
  EventFormData,
  EventStatus,
} from '@/modules/events/types/event.types'

interface ApprovedRequest {
  id: string
  time: string
  venue: string
  startDate?: string
  endDate?: string
}

export const buildEventFormPayload = (
  values: EventFormData,
  isCustomEventType: boolean,
  selectedRequest: ApprovedRequest | undefined,
  mode: 'create' | 'edit',
  selectedCommitteeId: string,
): EventFormPayload => ({
  name: values.name,
  description: values.description,
  committeeId: mode === 'edit' ? values.committeeId : selectedCommitteeId,
  eventTypeId: values.eventTypeId,
  requestId: isCustomEventType ? values.requestId || undefined : undefined,
  startTime: isCustomEventType
    ? selectedRequest?.time || (values.startTime ?? '').trim()
    : (values.startTime ?? '').trim(),
  endTime: isCustomEventType
    ? selectedRequest?.time || (values.endTime ?? '').trim()
    : (values.endTime ?? '').trim(),
  venue: isCustomEventType ? selectedRequest?.venue || values.venue.trim() : values.venue.trim(),
  startDate: isCustomEventType
    ? selectedRequest?.startDate || (values.startDate ? values.startDate.toISOString() : '')
    : values.startDate
      ? values.startDate.toISOString()
      : '',
  endDate: isCustomEventType
    ? selectedRequest?.endDate || (values.endDate ? values.endDate.toISOString() : '')
    : values.endDate
      ? values.endDate.toISOString()
      : '',
  status: values.status as EventStatus,
  imageUrl: values.removeIdentityImage ? '' : values.imageUrl,
})
