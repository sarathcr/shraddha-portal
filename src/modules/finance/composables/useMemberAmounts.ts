import { computed, ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { fundCollectionService } from '../services/fundCollectionService'
import { getApiErrorMessage, getApiErrorStatus, getApiFieldErrors } from '../services/apiError'
import type { MemberAmountValues } from '../components/MemberAmountDialog.vue'
import type { MarkVariant } from '../components/MarkPaidDialog.vue'
import type {
  CollectionKind,
  FundGroupCollectionDto,
  MemberContributionDto,
} from '../types/fundCollection.types'

export type MemberAmountDialogMode = 'add' | 'edit'

interface AmountTarget {
  group: FundGroupCollectionDto
  member: MemberContributionDto
}

/** What a delete confirmation removes: a recorded amount or a mark */
export interface DeleteTarget extends AmountTarget {
  kind: 'amount' | 'mark'
}

interface MemberAmountDeps {
  kind: CollectionKind
  /** The month (`YYYY-MM`) or the voluntary contribution id */
  key: Ref<string>
  committeeId: Ref<string | null>
  /** Reloads the page; totals and statuses always come from the server */
  reload: () => Promise<void>
}

interface RunnerDeps {
  error: Ref<string>
  saving: Ref<boolean>
  dialogOpen: () => boolean
  /** Closes the amount dialog and the delete confirmation */
  done: () => void
  reload: () => Promise<void>
}

/**
 * Runs a save or delete: success toast, close and reload. Field errors stay in the open dialog;
 * a `409` (committee became Inactive) closes everything and reloads into read-only.
 */
function useAmountRunner(deps: RunnerDeps) {
  const toast = useAppToast()

  const fail = async (err: unknown, summary: string): Promise<void> => {
    const fieldErrors = Object.values(getApiFieldErrors(err))
    if (fieldErrors.length && deps.dialogOpen()) {
      deps.error.value = fieldErrors.join(' ')
      return
    }
    const detail = getApiErrorMessage(err, 'Unable to save the amount.')
    toast.add({ severity: 'error', summary, detail, life: 5000 })
    if (getApiErrorStatus(err) !== 409) {
      deps.error.value = detail
      return
    }
    deps.done()
    await deps.reload()
  }

  return async (action: () => Promise<unknown>, success: string, summary: string) => {
    deps.saving.value = true
    try {
      await action()
      toast.add({ severity: 'success', summary: 'Saved', detail: success, life: 3000 })
      deps.done()
      await deps.reload()
    } catch (err) {
      await fail(err, summary)
    } finally {
      deps.saving.value = false
    }
  }
}

/** Mark as Paid / Mark as Not Paid dialog: a required comment, its own errors, and the shared runner rules */
function useMarkPaid(deps: MemberAmountDeps) {
  const markTarget = ref<AmountTarget | null>(null)
  const markVariant = ref<MarkVariant>('paid')
  const markError = ref('')
  const markSaving = ref(false)

  const openMark = (
    variant: MarkVariant,
    group: FundGroupCollectionDto,
    member: MemberContributionDto,
  ): void => {
    markError.value = ''
    markVariant.value = variant
    markTarget.value = { group, member }
  }
  const closeMark = (): void => {
    markTarget.value = null
  }

  const run = useAmountRunner({
    error: markError,
    saving: markSaving,
    dialogOpen: () => markTarget.value !== null,
    done: closeMark,
    reload: deps.reload,
  })

  const confirmMark = async (comment: string): Promise<void> => {
    if (!markTarget.value || !deps.committeeId.value) return
    const path = amountPath(deps, markTarget.value)
    const payload = { committeeId: deps.committeeId.value, comment }
    const notPaid = markVariant.value === 'not-paid'
    await run(
      () =>
        notPaid
          ? fundCollectionService.markMemberNotPaid(path, payload)
          : fundCollectionService.markMemberPaid(path, payload),
      notPaid ? 'Marked as not paid.' : 'Marked as paid.',
      notPaid ? 'Mark as Not Paid failed' : 'Mark as Paid failed',
    )
  }

  return { markTarget, markVariant, markError, markSaving, openMark, closeMark, confirmMark }
}

const amountPath = (deps: MemberAmountDeps, { group, member }: AmountTarget) => ({
  kind: deps.kind,
  key: deps.key.value,
  fundGroupId: group.fundGroupId,
  memberId: member.memberId,
})

/** Delete Amount and Remove Mark share one confirmation; the toast says which it was */
function useDeleteFlow(
  deps: MemberAmountDeps,
  run: ReturnType<typeof useAmountRunner>,
  deleteTarget: Ref<DeleteTarget | null>,
) {
  const askDelete = (
    kind: DeleteTarget['kind'],
    group: FundGroupCollectionDto,
    member: MemberContributionDto,
  ): void => {
    deleteTarget.value = { kind, group, member }
  }

  const confirmDelete = async (): Promise<void> => {
    if (!deleteTarget.value || !deps.committeeId.value) return
    const path = amountPath(deps, deleteTarget.value)
    const committeeId = deps.committeeId.value
    const mark = deleteTarget.value.kind === 'mark'
    await run(
      () => fundCollectionService.deleteMemberAmount(path, committeeId),
      mark ? 'Mark removed.' : 'Amount deleted.',
      mark ? 'Remove Mark failed' : 'Delete failed',
    )
  }

  return { askDelete, confirmDelete }
}

/** Add Amount or Edit Amount through the runner: toast, close and reload */
const saveAmount = async (
  deps: MemberAmountDeps,
  run: ReturnType<typeof useAmountRunner>,
  mode: MemberAmountDialogMode | null,
  target: AmountTarget | null,
  values: MemberAmountValues,
): Promise<void> => {
  if (!target || !deps.committeeId.value) return
  const payload = { committeeId: deps.committeeId.value, ...values }
  const path = amountPath(deps, target)
  const success = mode === 'edit' ? 'Amount updated.' : 'Amount added.'
  await run(() => fundCollectionService.setMemberAmount(path, payload), success, 'Save failed')
}

/** Edit: the paid amount; monthly Add: the due amount captured at generate; voluntary Add: none */
const prefillAmount = (
  mode: MemberAmountDialogMode | null,
  target: AmountTarget | null,
): number | null => {
  if (!mode || !target) return null
  return mode === 'edit' ? target.member.paidAmount : target.member.dueAmount
}

/**
 * Add, edit and delete member amounts, Mark as Paid and Remove Mark, with toasts, delete
 * confirmation and the `409` reload
 */
export function useMemberAmounts(deps: MemberAmountDeps) {
  const mode = ref<MemberAmountDialogMode | null>(null)
  const target = ref<AmountTarget | null>(null)
  const deleteTarget = ref<DeleteTarget | null>(null)
  const error = ref('')
  const saving = ref(false)

  const open = (
    next: MemberAmountDialogMode,
    g: FundGroupCollectionDto,
    m: MemberContributionDto,
  ) => {
    target.value = { group: g, member: m }
    error.value = ''
    mode.value = next
  }
  const close = (): void => {
    mode.value = null
  }

  const run = useAmountRunner({
    error,
    saving,
    dialogOpen: () => mode.value !== null,
    done: () => {
      close()
      deleteTarget.value = null
    },
    reload: deps.reload,
  })

  const save = (values: MemberAmountValues) =>
    saveAmount(deps, run, mode.value, target.value, values)
  const { askDelete, confirmDelete } = useDeleteFlow(deps, run, deleteTarget)
  const defaultAmount = computed(() => prefillAmount(mode.value, target.value))

  return {
    mode,
    target,
    deleteTarget,
    error,
    saving,
    open,
    close,
    save,
    defaultAmount,
    askDelete,
    confirmDelete,
    ...useMarkPaid(deps),
  }
}
