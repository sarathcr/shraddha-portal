import { computed, ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { getApiErrorMessage, isStaleActionError } from '@/modules/request-management/utils/apiError'
import { plainTextToHtml } from '@/modules/request-management/utils/richText'

export type CancellationReviewAction = 'ApproveCancellation' | 'RejectCancellation'

const OUTCOMES = {
  ApproveCancellation: {
    title: 'Approve Cancellation',
    message: 'Approve this cancellation? The request is cancelled and its approval flow ends.',
    variant: 'primary',
    summary: 'Cancellation Approved',
    success: 'Cancellation approved. The request has been cancelled.',
  },
  RejectCancellation: {
    title: 'Reject Cancellation',
    message: 'Reject this cancellation? The approval flow continues where it paused.',
    variant: 'primary',
    summary: 'Cancellation Rejected',
    success: 'Cancellation rejected. The approval flow continues.',
  },
} as const

const FAILED = 'Failed to record your decision. Please try again.'

/** Sends a confirmed decision. A failure keeps the comment; 403 and 422 reload the details. */
function useReviewSubmission(request: Ref<RequestDto | null>, comment: Ref<string>) {
  const store = useRequestStore()
  const toast = useAppToast()
  const submitting = ref<CancellationReviewAction | null>(null)

  const submit = async (action: CancellationReviewAction): Promise<void> => {
    const id = request.value?.id
    if (!id || submitting.value) return
    submitting.value = action
    try {
      await store.submitAction(id, { action, message: plainTextToHtml(comment.value) })
      comment.value = ''
      const { summary, success } = OUTCOMES[action]
      toast.add({ severity: 'success', summary, detail: success, life: 3000 })
    } catch (err) {
      console.error('Failed to review the cancellation', err)
      const detail = getApiErrorMessage(err, FAILED)
      toast.add({ severity: 'error', summary: 'Error', detail, life: 4000 })
      if (isStaleActionError(err)) await store.loadRequest(id)
    } finally {
      submitting.value = null
    }
  }

  return { submitting, submit }
}

/** The requester's decision on a pending cancellation: comment, confirmation, then submission. */
export function useCancellationReview(request: Ref<RequestDto | null>) {
  const comment = ref('')
  const commentError = ref<string | null>(null)
  const awaitingConfirmation = ref<CancellationReviewAction | null>(null)
  const { submitting, submit } = useReviewSubmission(request, comment)

  /** The pending cancellation, when the caller may review it */
  const reviewable = computed(() => {
    const actions = request.value?.availableActions ?? []
    const allowed =
      actions.includes('ApproveCancellation') || actions.includes('RejectCancellation')
    return allowed ? (request.value?.cancellation ?? null) : null
  })

  const setComment = (value: string): void => {
    comment.value = value
    commentError.value = null
  }

  const review = (action: CancellationReviewAction): void => {
    if (submitting.value) return
    commentError.value = comment.value.trim() ? null : 'A comment is required'
    if (!commentError.value) awaitingConfirmation.value = action
  }

  const confirm = async (): Promise<void> => {
    const action = awaitingConfirmation.value
    awaitingConfirmation.value = null
    if (action) await submit(action)
  }

  const dismiss = (): void => {
    awaitingConfirmation.value = null
  }

  // Keeps the wording of the last choice while the dialog animates closed
  const dialog = computed(() => OUTCOMES[awaitingConfirmation.value ?? 'RejectCancellation'])

  return {
    reviewable,
    comment,
    commentError,
    submitting,
    awaitingConfirmation,
    dialog,
    setComment,
    review,
    confirm,
    dismiss,
  }
}
