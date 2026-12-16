import type { EventType } from '@/modules/events/types/eventType.model'
import type { ApiResponse } from '@/shared/types'
import type { ActivityHistoryDto } from '@/shared/types/history.types'

export interface EventTypeMutationPayload {
  name?: string
  eventTypeName?: string
  description?: string
  isCustom?: boolean
}

export const mockEventTypesFixture: EventType[] = [
  {
    id: 'event-type-1',
    name: 'Community Event',
    eventTypeName: 'Community Event',
    description: 'Request-backed community event.',
    isCustom: false,
  },
  {
    id: 'event-type-2',
    name: 'Training Session',
    eventTypeName: 'Training Session',
    description: 'Approved request-backed training activity.',
    isCustom: false,
  },
  {
    id: 'event-type-3',
    name: 'Custom Event',
    eventTypeName: 'Custom Event',
    description: 'Custom event scheduled without request binding.',
    isCustom: true,
  },
]

export const normalizeEventTypeFixture = (payload: EventTypeMutationPayload): EventType => {
  const name = String(payload.name ?? payload.eventTypeName ?? '').trim()
  return {
    id: payload.name ? 'event-type-created' : 'event-type-updated',
    name,
    eventTypeName: name,
    description: String(payload.description ?? '').trim(),
    isCustom: Boolean(payload.isCustom),
  }
}

export const mockEventTypeHistory: ActivityHistoryDto[] = [
  {
    id: 'event-type-audit-2',
    module: 'Committee',
    feature: 'EventTypes',
    entityType: 'EventType',
    entityId: 'event-type-1',
    actionType: 'Updated',
    description: 'Updated event type Community Event',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-11-20T10:30:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      {
        fieldName: 'Description',
        previousValue: 'Community event.',
        currentValue: 'Request-backed community event.',
      },
      { fieldName: 'IsCustom', previousValue: 'false', currentValue: 'false' },
    ],
  },
  {
    id: 'event-type-audit-1',
    module: 'Committee',
    feature: 'EventTypes',
    entityType: 'EventType',
    entityId: 'event-type-1',
    actionType: 'Created',
    description: 'Created event type Community Event',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-11-18T08:15:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'Name', previousValue: null, currentValue: 'Community Event' },
      { fieldName: 'IsCustom', previousValue: null, currentValue: 'false' },
    ],
  },
]

export const mockEventTypeHistoryResponse: ApiResponse<ActivityHistoryDto[]> = {
  succeeded: true,
  message: 'Event type history fetched successfully.',
  data: mockEventTypeHistory,
  totalRecords: mockEventTypeHistory.length,
}
