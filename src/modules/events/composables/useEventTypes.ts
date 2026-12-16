import { ref, onMounted, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { getEventTypes, normalizeEventTypeApiError } from '../services/eventTypeService'
import type { ApiResponse } from '@/shared/types'
import type { EventType, UseEventTypesReturn } from '@/modules/events/types/event.types'

export function useEventTypes(): UseEventTypesReturn {
  const eventTypes: Ref<EventType[]> = ref([])
  const loading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
  const toast = useAppToast()
  let inFlightRequest: Promise<void> | null = null

  const fetchAllEventTypes = (): Promise<void> => {
    if (inFlightRequest) return inFlightRequest

    inFlightRequest = (async () => {
      try {
        loading.value = true
        error.value = null

        const response: ApiResponse<EventType[]> = await getEventTypes(-1, -1)

        if (response.succeeded) {
          eventTypes.value = response.data ?? []
        } else {
          error.value = response.message || 'Failed to fetch event types.'
          toast.add({
            severity: 'error',
            summary: 'Error',
            detail: error.value,
            life: 3000,
          })
        }
      } catch (err: unknown) {
        error.value = normalizeEventTypeApiError(
          err,
          'An error occurred while fetching event types.',
        )
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: error.value,
          life: 3000,
        })
        console.error('Error fetching event types:', err)
      } finally {
        loading.value = false
        inFlightRequest = null
      }
    })()

    return inFlightRequest
  }

  onMounted(() => {
    void fetchAllEventTypes()
  })

  return {
    eventTypes,
    loading,
    error,
    fetchAllEventTypes,
  }
}
