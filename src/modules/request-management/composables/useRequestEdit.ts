import { computed, nextTick, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { useAppToast } from '@/shared/composables/useAppToast'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { getApiErrorMessage, isGoneError } from '@/modules/request-management/utils/apiError'
import { useRequestForm } from './useRequestForm'
import { useRequestPrefill } from './useRequestPrefill'

const NOT_EDITABLE = 'This request cannot be edited.'
const SAVE_FAILED = 'Failed to update request. Please try again.'

/** Loads the request being edited; `source` stays empty unless the API allows editing it. */
function useEditableRequest(id: string) {
  const store = useRequestStore()
  const source = shallowRef<RequestDto | null>(null)
  const isLoading = ref(true)
  const loadError = ref<string | null>(null)

  onMounted(async () => {
    await store.loadRequest(id)
    const loaded = store.currentRequest
    if (loaded?.id === id && loaded.canEdit === true) source.value = loaded
    else loadError.value = store.currentError || NOT_EDITABLE
    isLoading.value = false
  })

  return { source, isLoading, loadError }
}

export function useRequestEdit(id: string) {
  const router = useRouter()
  const toast = useAppToast()
  const store = useRequestStore()
  const form = useRequestForm()
  const request = useEditableRequest(id)
  const prefill = useRequestPrefill(form, request.source)
  const isSubmitting = ref(false)
  const detailsPath = `/requests/${encodeURIComponent(id)}`
  const canSave = computed(() => prefill.isPrefilled.value && form.isReady.value)

  /** Navigates first, so the toast is shown by the screen the user lands on. */
  const leaveWith = async (
    path: string,
    severity: 'success' | 'error',
    detail: string,
  ): Promise<void> => {
    await router.push(path)
    await nextTick()
    const summary = severity === 'success' ? 'Success' : 'Error'
    toast.add({ severity, summary, detail, life: severity === 'error' ? 4000 : 3000 })
  }

  const onSubmit = async (): Promise<void> => {
    if (!canSave.value || isSubmitting.value) return
    if (!form.validate()) return
    isSubmitting.value = true
    try {
      await store.updateRequest(id, form.toDto())
      await leaveWith(detailsPath, 'success', 'Request updated successfully')
    } catch (err) {
      console.error('Failed to update request', err)
      const detail = getApiErrorMessage(err, SAVE_FAILED)
      if (isGoneError(err)) await leaveWith('/requests', 'error', detail)
      else toast.add({ severity: 'error', summary: 'Error', detail, life: 4000 })
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    form,
    ...prefill,
    isLoading: request.isLoading,
    loadError: request.loadError,
    isSubmitting,
    canSave,
    detailsPath,
    onSubmit,
    onCancel: () => router.push(detailsPath),
    goToList: () => router.push('/requests'),
  }
}
