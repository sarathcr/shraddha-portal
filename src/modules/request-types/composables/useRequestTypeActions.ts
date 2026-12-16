import { ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { requestTypeService } from '../services/requestTypeService'
import type { RequestType, RequestTypePayload } from '../types/requestType.types'

export interface UseRequestTypeActions {
  saving: Ref<boolean>
  saveError: Ref<string | null>
  save: (payload: RequestTypePayload, id?: RequestType['id']) => Promise<boolean>
  remove: (row: RequestType) => Promise<boolean>
  toggleStatus: (row: RequestType, isActive: boolean) => Promise<void>
}

const messageOf = (err: unknown, fallback: string): string =>
  err instanceof Error ? err.message : fallback

export function useRequestTypeActions(reload: () => Promise<void>): UseRequestTypeActions {
  const toast = useAppToast()
  const saving = ref(false)
  const saveError = ref<string | null>(null)

  const notify = (severity: 'success' | 'error', detail: string): void =>
    toast.add({
      severity,
      summary: severity === 'success' ? 'Success' : 'Error',
      detail,
      life: 3000,
    })

  const save: UseRequestTypeActions['save'] = async (payload, id) => {
    saving.value = true
    saveError.value = null
    try {
      const result =
        id === undefined
          ? await requestTypeService.create(payload)
          : await requestTypeService.update(id, payload)
      notify('success', result.message)
      await reload()
      return true
    } catch (err) {
      saveError.value = messageOf(err, 'Failed to save request type.')
      notify('error', saveError.value)
      return false
    } finally {
      saving.value = false
    }
  }

  const remove: UseRequestTypeActions['remove'] = async (row) => {
    try {
      notify('success', (await requestTypeService.remove(row.id)).message)
      await reload()
      return true
    } catch (err) {
      notify('error', messageOf(err, 'Failed to delete request type.'))
      return false
    }
  }

  const toggleStatus: UseRequestTypeActions['toggleStatus'] = async (row, isActive) => {
    try {
      notify('success', (await requestTypeService.updateStatus(row.id, isActive)).message)
      row.isActive = isActive
    } catch (err) {
      notify('error', messageOf(err, 'Failed to update status.'))
    }
  }

  return { saving, saveError, save, remove, toggleStatus }
}
