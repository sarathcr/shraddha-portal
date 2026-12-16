import type { Ref } from 'vue'
import type { Event, EventFormData } from '@/modules/events/types/event.types'

const toDateValue = (value: unknown): Date | null => {
  if (value instanceof Date) return value
  if (value == null) return null

  const date = new Date(String(value))
  return Number.isNaN(date.getTime()) ? null : date
}

const normalizeEventFormData = (row: Record<string, unknown>): EventFormData => ({
  id: typeof row.id === 'string' || typeof row.id === 'number' ? String(row.id) : undefined,
  name: String(row.name ?? ''),
  description: String(row.description ?? ''),
  committeeId: String(row.committeeId ?? 'committee-1'),
  eventTypeId: String(row.eventTypeId ?? ''),
  requestId: row.requestId ? String(row.requestId) : undefined,
  startTime: row.startTime ? String(row.startTime) : '',
  endTime: row.endTime ? String(row.endTime) : '',
  venue: String(row.venue ?? ''),
  startDate: toDateValue(row.startDate),
  endDate: toDateValue(row.endDate),
  status: (row.status as EventFormData['status']) || 'Pending',
})

export function useEventListEdit({
  filteredEvents,
  selectedEvent,
  formMode,
  eventFormDialogVisible,
  eventFormRef,
}: {
  filteredEvents: Ref<Event[]>
  selectedEvent: Ref<EventFormData | null>
  formMode: Ref<'create' | 'edit'>
  eventFormDialogVisible: Ref<boolean>
  eventFormRef: Ref<{ onSubmit?: () => void } | null>
}) {
  const handleEditEvent = (row: Record<string, unknown>): void => {
    selectedEvent.value = normalizeEventFormData(row)
    formMode.value = 'edit'
    eventFormDialogVisible.value = true
  }

  const handleCardEdit = (id?: string | number): void => {
    const current = filteredEvents.value.find((item) => String(item.id) === String(id))
    if (!current) return

    handleEditEvent({ ...current })
  }

  const triggerEventFormSubmit = (): void => {
    eventFormRef.value?.onSubmit?.()
  }

  return {
    handleEditEvent,
    handleCardEdit,
    triggerEventFormSubmit,
  }
}
