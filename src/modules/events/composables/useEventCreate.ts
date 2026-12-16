import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEventFormList } from './useEventFormList'
import { getCommitteeList } from '@/modules/events/services/event.services'
import type { EventFormPayload, CommitteeList } from '@/modules/events/types/event.types'

/* eslint-disable max-lines-per-function */
export function useEventCreate() {
  const router = useRouter()
  const route = useRoute()
  const { submitEvent } = useEventFormList()
  const isSubmitting = ref(false)
  const committees = ref<CommitteeList[]>([])
  const selectedCommitteeId = ref(route.query.committeeId ? String(route.query.committeeId) : '')

  const loadCommittees = async (): Promise<void> => {
    try {
      committees.value = await getCommitteeList()
      const active = committees.value.find(
        (c) =>
          c.isActive === true ||
          c.isActive === 1 ||
          c.isActive === '1' ||
          (typeof c.isActive === 'string' && ['true', 'active'].includes(c.isActive.toLowerCase())),
      )
      const requestedCommitteeId = route.query.committeeId ? String(route.query.committeeId) : ''
      const requestedCommittee = committees.value.find(
        (committee) => committee.id === requestedCommitteeId,
      )
      selectedCommitteeId.value =
        requestedCommittee?.id ?? active?.id ?? committees.value[0]?.id ?? ''
    } catch {
      // non-fatal; form still usable
    }
  }

  const onSubmit = async (payload: EventFormPayload): Promise<void> => {
    if (isSubmitting.value) return
    isSubmitting.value = true
    try {
      const resp = await submitEvent(payload)
      if (!resp.data) return
      await router.push('/events')
    } catch (err) {
      console.error('Failed to create event', err)
    } finally {
      isSubmitting.value = false
    }
  }

  const onCancel = async (): Promise<void> => {
    await router.push('/events')
  }

  return {
    committees,
    selectedCommitteeId,
    loadCommittees,
    isSubmitting,
    onSubmit,
    onCancel,
  }
}
