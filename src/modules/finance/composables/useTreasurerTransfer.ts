import { ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { fundCollectionService } from '../services/fundCollectionService'
import { getApiErrorMessage, getApiErrorStatus, getApiFieldErrors } from '../services/apiError'
import type { CollectionKind, FundGroupCollectionDto } from '../types/fundCollection.types'

export interface TransferValues {
  amount: number
  screenshot: File
}

interface TransferDeps {
  kind: CollectionKind
  /** The month (`YYYY-MM`) or the voluntary contribution id */
  key: Ref<string>
  committeeId: Ref<string | null>
  /** Reloads the page; transferred totals always come from the server */
  reload: () => Promise<void>
}

const SUBMITTED = 'Transfer submitted for Treasurer approval.'

/**
 * Transfer to Treasurer for one fund group at a time: field errors stay in the dialog, other
 * failures toast, and a `409` (committee became Inactive) closes the dialog and reloads.
 */
export function useTreasurerTransfer(deps: TransferDeps) {
  const toast = useAppToast()
  const group = ref<FundGroupCollectionDto | null>(null)
  const fieldErrors = ref<Record<string, string>>({})
  const error = ref('')
  const saving = ref(false)

  const open = (next: FundGroupCollectionDto): void => {
    fieldErrors.value = {}
    error.value = ''
    group.value = next
  }

  const close = (): void => {
    group.value = null
  }

  const fail = async (err: unknown): Promise<void> => {
    const fields = getApiFieldErrors(err)
    if (Object.keys(fields).length) {
      fieldErrors.value = fields
      return
    }
    const detail = getApiErrorMessage(err, 'Unable to record the transfer.')
    toast.add({ severity: 'error', summary: 'Transfer failed', detail, life: 5000 })
    if (getApiErrorStatus(err) !== 409) {
      error.value = detail
      return
    }
    close()
    await deps.reload()
  }

  const submit = async (values: TransferValues): Promise<void> => {
    if (!group.value || !deps.committeeId.value) return
    const target = { kind: deps.kind, key: deps.key.value, fundGroupId: group.value.fundGroupId }
    saving.value = true
    try {
      await fundCollectionService.createTransfer(target, {
        committeeId: deps.committeeId.value,
        ...values,
      })
      toast.add({ severity: 'success', summary: 'Submitted', detail: SUBMITTED, life: 4000 })
      close()
      await deps.reload()
    } catch (err) {
      await fail(err)
    } finally {
      saving.value = false
    }
  }

  return { group, fieldErrors, error, saving, open, close, submit }
}
