import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useEventFormList } from './useEventFormList'
import { getEventById } from '@/modules/events/services/event.services'
import type { EventFormData, EventFormPayload } from '@/modules/events/types/event.types'

/* eslint-disable max-lines-per-function */

const toDateValue = (value: unknown, timeValue?: unknown): Date | null => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    return combineDateValue(value, timeValue)
  }
  if (value == null) return null

  const raw = String(value).trim()
  const iso = /^([12]\d{3})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(raw)
  if (iso) {
    const explicitTime = typeof timeValue === 'string' ? timeValue : ''
    const time = explicitTime || (iso[4] ? `${iso[4]}:${iso[5]}` : '')
    const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
    return combineDateValue(date, time)
  }

  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return null
  return combineDateValue(date, timeValue)
}

const combineDateValue = (date: Date, timeValue?: unknown): Date => {
  const time = typeof timeValue === 'string' ? timeValue.trim() : ''
  const match = /^([01]?\d|2[0-3]):([0-5]\d)/.exec(time)
  if (match) date.setHours(Number(match[1]), Number(match[2]), 0, 0)
  return date
}

export function useEventEdit(eventId: string) {
  const router = useRouter()
  const { submitEvent } = useEventFormList()
  const isSubmitting = ref(false)
  const isLoading = ref(false)
  const loadError = ref<string | null>(null)
  const initialData = ref<EventFormData | null>(null)

  const loadEvent = async (): Promise<void> => {
    if (!eventId) {
      loadError.value = 'Event ID is missing.'
      return
    }
    isLoading.value = true
    loadError.value = null
    try {
      const response = await getEventById(eventId)
      if (response.succeeded && response.data) {
        const e = response.data
        initialData.value = {
          id: e.id,
          name: e.name,
          description: e.description,
          committeeId: e.committeeId,
          eventTypeId: e.eventTypeId,
          requestId: e.requestId,
          startTime: e.startTime ?? '',
          endTime: e.endTime ?? '',
          venue: e.venue ?? '',
          startDate: toDateValue(e.startDate, e.startTime),
          endDate: toDateValue(e.endDate, e.endTime),
          status: e.status || 'Pending',
          imageUrl: e.imageUrl,
        }
      } else {
        loadError.value = response.message || 'Event not found.'
      }
    } catch {
      loadError.value = 'Unable to load event details.'
    } finally {
      isLoading.value = false
    }
  }

  const onSubmit = async (payload: EventFormPayload): Promise<void> => {
    if (isSubmitting.value) return
    isSubmitting.value = true
    try {
      const resp = await submitEvent(payload, eventId)
      if (!resp.data) return
      await router.push(`/events/${encodeURIComponent(eventId)}`)
    } catch (err) {
      console.error('Failed to update event', err)
    } finally {
      isSubmitting.value = false
    }
  }

  const onCancel = async (): Promise<void> => {
    await router.push(`/events/${encodeURIComponent(eventId)}`)
  }

  return {
    initialData,
    isLoading,
    loadError,
    isSubmitting,
    loadEvent,
    onSubmit,
    onCancel,
  }
}
