import type { Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { fundCollectionService } from '../services/fundCollectionService'
import { getApiErrorMessage, getApiErrorStatus, getApiFieldErrors } from '../services/apiError'
import { useCommitteeListing } from './useCommitteeListing'
import type { SaveResult } from './useFundGroups'

/** Create, edit and delete; a `409` (committee became Inactive) asks the page to reload */
function useVoluntaryWrites(
  committeeId: Ref<string | null>,
  refresh: () => Promise<void>,
  onConflict: () => void | Promise<void>,
) {
  const toast = useAppToast()

  const failed = async (err: unknown, summary: string, fallback: string) => {
    toast.add({ severity: 'error', summary, detail: getApiErrorMessage(err, fallback), life: 5000 })
    // Reloading is harmless for a 409 that only blocked a delete (amounts recorded)
    if (getApiErrorStatus(err) === 409) await onConflict()
  }

  const save = async (name: string, description: string, id?: string): Promise<SaveResult> => {
    if (!committeeId.value) return { ok: false, fieldErrors: {} }
    const payload = { committeeId: committeeId.value, name, description }
    try {
      if (id) await fundCollectionService.updateVoluntary(id, payload)
      else await fundCollectionService.createVoluntary(payload)
      const detail = id ? 'Voluntary contribution updated.' : 'Voluntary contribution created.'
      toast.add({ severity: 'success', summary: 'Saved', detail, life: 3000 })
      await refresh()
      return { ok: true }
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors }
      await failed(err, 'Save failed', 'Unable to save the voluntary contribution.')
      return { ok: false, fieldErrors: {} }
    }
  }

  const remove = async (id: string): Promise<boolean> => {
    try {
      await fundCollectionService.deleteVoluntary(id)
      toast.add({
        severity: 'success',
        summary: 'Deleted',
        detail: 'Voluntary contribution deleted.',
        life: 3000,
      })
      await refresh()
      return true
    } catch (err) {
      await failed(err, 'Delete failed', 'Unable to delete the voluntary contribution.')
      return false
    }
  }

  return { save, remove }
}

/** Voluntary listing of a committee, filtered by the optional search, with create, edit and delete */
export function useVoluntaryContributions(
  committeeId: Ref<string | null>,
  onConflict: () => void | Promise<void>,
  search?: Ref<string>,
) {
  const listing = useCommitteeListing(
    committeeId,
    (id, term) => fundCollectionService.getVoluntary(id, term),
    'Failed to load voluntary contributions.',
    search,
  )
  return { ...listing, ...useVoluntaryWrites(committeeId, listing.fetch, onConflict) }
}
