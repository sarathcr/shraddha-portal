import { computed, ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { getApiErrorMessage, isStaleActionError } from '@/modules/request-management/utils/apiError'
import { isRichTextEmpty } from '@/modules/request-management/utils/richText'

type Toast = ReturnType<typeof useAppToast>

const showToast = (
  toast: Toast,
  severity: 'success' | 'error',
  summary: string,
  detail: string,
) => {
  try {
    toast.add({ severity, summary, detail, life: severity === 'error' ? 4000 : 3000 })
  } catch {
    // Toast fallback
  }
}

/** The requester's answer to a concern raised on their request. */
export function useRequesterResolution(request: Ref<RequestDto | null>) {
  const store = useRequestStore()
  const toast = useAppToast()
  const isSubmitting = ref(false)
  const commentHtml = ref('')
  const error = ref<string | null>(null)

  const canResolve = computed(
    (): boolean => request.value?.availableActions.includes('ResolveConcern') ?? false,
  )
  const latestConcern = computed(
    () => request.value?.history.filter((h) => h.action === 'ConcernRaised').at(-1) ?? null,
  )

  const setComment = (value: string): void => {
    commentHtml.value = value
    error.value = null
  }

  const submit = async (id: string): Promise<void> => {
    isSubmitting.value = true
    try {
      const message = commentHtml.value.trim()
      await store.submitAction(id, { action: 'ResolveConcern', message })
      const detail = 'Concern addressed. Request returned to the approval flow.'
      showToast(toast, 'success', 'Flow Resumed', detail)
      commentHtml.value = ''
    } catch (err) {
      console.error('Failed to resolve concern', err)
      const fallback = 'Failed to re-continue flow. Please try again.'
      showToast(toast, 'error', 'Error', getApiErrorMessage(err, fallback))
      if (isStaleActionError(err)) await store.loadRequest(id)
    } finally {
      isSubmitting.value = false
    }
  }

  const recontinue = async (): Promise<void> => {
    if (!request.value || isSubmitting.value) return
    error.value = null
    if (isRichTextEmpty(commentHtml.value)) {
      error.value = 'Resolution comments are required to re-continue flow'
      return
    }
    await submit(request.value.id)
  }

  return { canResolve, latestConcern, commentHtml, error, isSubmitting, setComment, recontinue }
}
