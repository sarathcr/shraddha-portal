import type {
  EventFormPayload,
  EventFormData,
  EventStatus,
} from '@/modules/events/types/event.types'

interface ApprovedRequest {
  id: string
  startTime?: string
  endTime?: string
  venue: string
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
    ? selectedRequest?.startTime || (values.startTime ?? '').trim()
    : (values.startTime ?? '').trim(),
  endTime: isCustomEventType
    ? selectedRequest?.endTime || (values.endTime ?? '').trim()
    : (values.endTime ?? '').trim(),
  venue: isCustomEventType ? selectedRequest?.venue || values.venue.trim() : values.venue.trim(),
  // Full UTC timestamps; a request's own dates carry no time, so the form's combined values are sent
  startDate: values.startDate ? values.startDate.toISOString() : '',
  endDate: values.endDate ? values.endDate.toISOString() : '',
  status: values.status as EventStatus,
  imageUrl: values.removeIdentityImage ? '' : values.imageUrl,
})
