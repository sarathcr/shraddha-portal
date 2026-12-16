import { ref, type Ref } from 'vue'
import type { CommitteeList, EventFormPayload } from '@/modules/events/types/event.types'
import {
  getCommitteeList,
  createEvent,
  updateEvent,
} from '@/modules/events/services/event.services'
import type { ApiResponse } from '@/shared/types'
import { useAppToast } from '@/shared/composables/useAppToast'

const createToastMessage = (id: string | undefined, resp: ApiResponse<EventFormPayload>) => {
  if (!resp.data) {
    return {
      severity: 'error' as const,
      summary: id ? 'Failed to Update Event' : 'Failed to Create Event',
      detail: resp.message || 'Unknown error',
      life: 4000,
    }
  }

  return {
    severity: 'success' as const,
    summary: id ? 'Event Updated' : 'Event Created',
    detail: resp.message || (id ? 'Event updated successfully' : 'Event created successfully'),
    life: 3000,
  }
}

export function useEventFormList(): {
  committees: Ref<CommitteeList[]>
  loading: Ref<boolean>
  error: Ref<string | null>
  loadCommittees: () => Promise<void>
  submitEvent: (payload: EventFormPayload, id?: string) => Promise<ApiResponse<EventFormPayload>>
} {
  const committees = ref<CommitteeList[]>([])
  const loading = ref(true)
  const error = ref<string | null>(null)
  const toast = useAppToast()

  const loadCommittees = async (): Promise<void> => {
    loading.value = true
    error.value = null
    try {
      committees.value = await getCommitteeList()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load committees'
    } finally {
      loading.value = false
    }
  }

  const submitEvent = async (payload: EventFormPayload, id?: string) => {
    loading.value = true
    error.value = null
    try {
      const resp = id ? await updateEvent(id, payload) : await createEvent(payload)
      toast.add(createToastMessage(id, resp))
      return resp
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save event'
      error.value = msg
      toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 4000 })
      throw err
    } finally {
      loading.value = false
    }
  }

  return { committees, loading, error, loadCommittees, submitEvent }
}
