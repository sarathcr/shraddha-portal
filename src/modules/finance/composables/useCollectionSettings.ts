import { ref, watch, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { fundCollectionService } from '../services/fundCollectionService'
import { getApiErrorMessage, getApiErrorStatus, getApiFieldErrors } from '../services/apiError'
import type { CollectionSettingsDto } from '../types/fundCollection.types'

export type SettingsSaveResult = { ok: true } | { ok: false; fieldErrors: Record<string, string> }

/**
 * The monthly collection amount of the selected committee: loads on every committee change and
 * saves with a toast. A `409` (committee became Inactive) calls `onConflict` to reload.
 */
export function useCollectionSettings(
  committeeId: Ref<string | null>,
  onConflict: () => Promise<void>,
) {
  const toast = useAppToast()
  const settings = ref<CollectionSettingsDto | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const saving = ref(false)

  const load = async (): Promise<void> => {
    settings.value = null
    error.value = null
    if (!committeeId.value) return
    loading.value = true
    try {
      settings.value = await fundCollectionService.getSettings(committeeId.value)
    } catch (err) {
      error.value = getApiErrorMessage(err, 'Unable to load the settings.')
    } finally {
      loading.value = false
    }
  }

  const fail = async (err: unknown): Promise<SettingsSaveResult> => {
    const fieldErrors = getApiFieldErrors(err)
    if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors }
    const detail = getApiErrorMessage(err, 'Unable to save the amount.')
    toast.add({ severity: 'error', summary: 'Save failed', detail, life: 5000 })
    if (getApiErrorStatus(err) === 409) await onConflict()
    return { ok: false, fieldErrors: {} }
  }

  const save = async (monthlyAmountPerMember: number): Promise<SettingsSaveResult> => {
    if (!committeeId.value) return { ok: false, fieldErrors: {} }
    saving.value = true
    try {
      settings.value = await fundCollectionService.saveSettings({
        committeeId: committeeId.value,
        monthlyAmountPerMember,
      })
      const detail = 'Monthly collection amount saved.'
      toast.add({ severity: 'success', summary: 'Saved', detail, life: 3000 })
      return { ok: true }
    } catch (err) {
      return fail(err)
    } finally {
      saving.value = false
    }
  }

  watch(committeeId, load, { immediate: true })

  return { settings, loading, error, saving, load, save }
}
