import { computed, type Ref } from 'vue'
import { useAuthStore } from '@/core/auth/authStore'
import { getUserIdFromToken } from '@/core/auth/tokenUtils'
import type {
  RequestDto,
  ApprovalStageDto,
  WorkflowAction,
} from '@/modules/request-management/types/request.types'
import type { ConcernTargetOption } from '@/modules/request-management/components/ApprovalDecisionPanel.vue'

const DECISION_ACTIONS: WorkflowAction[] = ['Approve', 'Cancel', 'RaiseConcern', 'ResolveConcern']

function buildConcernOptions(request: RequestDto, currentSeq: number): ConcernTargetOption[] {
  const reqOption: ConcernTargetOption = {
    sequence: 0,
    isRequester: true,
    title: 'Requester (Original Submitter)',
    approverName: request.createdBy,
    approverEmail: request.creatorEmail,
    label: `Requester: ${request.createdBy} (${request.creatorEmail})`,
  }
  const stageOptions: ConcernTargetOption[] = request.stages
    // Only stages before the current one: later approvers haven't seen the request yet
    .filter((s) => s.sequence < currentSeq)
    .map((s) => ({
      sequence: s.sequence,
      isRequester: false,
      title: s.title,
      approverName: s.approverName,
      approverEmail: s.approverEmail,
      label: `Stage ${s.sequence}: ${s.title} (${s.approverEmail})`,
    }))
  return [reqOption, ...stageOptions]
}

export function useApprovalState(
  request: Ref<RequestDto | null>,
  activeStage: Ref<ApprovalStageDto | undefined>,
) {
  const availableActions = computed(() => request.value?.availableActions ?? [])
  const canDecide = computed(() =>
    availableActions.value.some((action) => DECISION_ACTIONS.includes(action)),
  )
  const authStore = useAuthStore()
  const currentUserId = computed((): string | null => getUserIdFromToken(authStore.accessToken))

  const isWorkflowConcluded = computed(
    (): boolean => request.value?.status === 'Approved' || request.value?.status === 'Cancelled',
  )
  const isConcernMode = computed((): boolean => request.value?.status === 'ConcernRaised')

  const latestConcernHistory = computed(() => {
    if (!request.value) return null
    const items = request.value.history.filter((h) => h.action === 'ConcernRaised')
    return items[items.length - 1] || null
  })

  const stageWithConcern = computed(
    () => request.value?.stages.find((s) => s.status === 'ConcernRaised') || null,
  )

  // Decided from stage statuses: the latest approved stage can be taken back until the next acts
  const lastApprovedStage = computed(() => {
    const req = request.value
    if (!req || (req.status !== 'Approved' && req.status !== 'Pending')) return null
    const completed = req.stages.filter((s) => s.status === 'Completed')
    return completed[completed.length - 1] || null
  })

  const canRevoke = computed((): boolean => {
    // Stage ownership decides, not availableActions: an earlier approver loses revoke once the
    // next stage has approved, whatever the backend lists
    const stage = lastApprovedStage.value
    if (!stage || !currentUserId.value) return false
    if (request.value?.cancellation?.status === 'Pending') return false
    return String(stage.approverUserId) === currentUserId.value
  })

  const concernAssigneeOptions = computed<ConcernTargetOption[]>(() =>
    request.value
      ? buildConcernOptions(
          request.value,
          activeStage.value?.sequence ?? request.value.currentStageSequence,
        )
      : [],
  )

  return {
    availableActions,
    canDecide,
    canRevoke,
    isWorkflowConcluded,
    isConcernMode,
    latestConcernHistory,
    stageWithConcern,
    lastApprovedStage,
    concernAssigneeOptions,
  }
}
