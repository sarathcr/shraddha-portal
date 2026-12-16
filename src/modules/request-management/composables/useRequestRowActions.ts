import { ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { useAppToast } from '@/shared/composables/useAppToast'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { getApiErrorMessage, isGoneError } from '@/modules/request-management/utils/apiError'
import { usePlaceholderAction } from './usePlaceholderAction'

const DELETE_FAILED = 'Failed to delete request. Please try again.'

interface RowActionHandlers {
  /** Removes the deleted request from view */
  onDeleted: () => Promise<unknown>
  /** Refreshes the screen after the API reports the request gone or no longer permitted */
  onStale: () => Promise<unknown>
}

/** The confirm-then-delete flow behind the delete dialog. */
function useDeleteConfirmation({ onDeleted, onStale }: RowActionHandlers) {
  const store = useRequestStore()
  const toast = useAppToast()
  const pendingDelete = shallowRef<RequestDto | null>(null)
  const isDeleting = ref(false)

  const confirmDelete = async (): Promise<void> => {
    const target = pendingDelete.value
    if (!target || isDeleting.value) return
    isDeleting.value = true
    try {
      await store.deleteRequest(target.id)
      pendingDelete.value = null
      await onDeleted()
      const detail = 'Request deleted successfully'
      toast.add({ severity: 'success', summary: 'Success', detail, life: 3000 })
    } catch (err) {
      console.error('Failed to delete request', err)
      pendingDelete.value = null
      const detail = getApiErrorMessage(err, DELETE_FAILED)
      toast.add({ severity: 'error', summary: 'Error', detail, life: 4000 })
      if (isGoneError(err)) await onStale()
    } finally {
      isDeleting.value = false
    }
  }

  const dismissDelete = (): void => {
    if (!isDeleting.value) pendingDelete.value = null
  }

  return { pendingDelete, isDeleting, confirmDelete, dismissDelete }
}

/**
 * Edit and Delete for the Request list and details, driven only by the API's flags: `true` works,
 * `false` hides the control, and an absent flag keeps the "coming soon" placeholder.
 */
export function useRequestRowActions(handlers: RowActionHandlers) {
  const router = useRouter()
  const { notImplemented } = usePlaceholderAction()
  const deletion = useDeleteConfirmation(handlers)

  const showsEdit = (request: Pick<RequestDto, 'canEdit'>): boolean => request.canEdit !== false
  const showsDelete = (request: Pick<RequestDto, 'canDelete'>): boolean =>
    request.canDelete !== false

  const editRequest = (request: RequestDto): void => {
    if (request.canEdit === true) void router.push(`/requests/${request.id}/edit`)
    else if (request.canEdit === undefined) notImplemented('Edit request')
  }

  const deleteRequest = (request: RequestDto): void => {
    if (request.canDelete === true) deletion.pendingDelete.value = request
    else if (request.canDelete === undefined) notImplemented('Delete request')
  }

  return { ...deletion, showsEdit, showsDelete, editRequest, deleteRequest }
}
