import { ref, computed, watch, onMounted, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAppToast } from '@/shared/composables/useAppToast'
import type { ApprovalStageDto, RequestDto } from '@/modules/request-management/types/request.types'
import type { ConcernTargetOption } from '@/modules/request-management/components/ApprovalDecisionPanel.vue'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import { useApprovalState } from './useApprovalState'
import { useApprovalActions } from './useApprovalActions'

function updateTargetSelection(
  newReq: RequestDto | null,
  options: ConcernTargetOption[],
  currentSeq: number,
  targetRef: Ref<ConcernTargetOption | null>,
): void {
  if (!newReq || options.length === 0) {
    targetRef.value = null
    return
  }
  if (currentSeq === 1) {
    targetRef.value = options.find((o) => o.isRequester) || options[0]
    return
  }
  const prevOption = options.find((o) => !o.isRequester && o.sequence === currentSeq - 1)
  targetRef.value = prevOption || options[0]
}

function useConcernTargetSelection(
  request: Ref<RequestDto | null>,
  activeStage: Ref<ApprovalStageDto | undefined>,
  options: Ref<ConcernTargetOption[]>,
): Ref<ConcernTargetOption | null> {
  const selected = ref<ConcernTargetOption | null>(null)
  watch(
    () => [request.value, options.value] as const,
    ([newReq, newOptions]) => {
      const currentSeq = activeStage.value?.sequence ?? newReq?.currentStageSequence ?? 1
      updateTargetSelection(newReq, newOptions, currentSeq, selected)
    },
    { immediate: true },
  )
  return selected
}

function showToastSafe(
  toast: ReturnType<typeof useAppToast>,
  sev: 'success' | 'info' | 'warn' | 'error',
  sum: string,
  det: string,
): void {
  try {
    toast.add({ severity: sev, summary: sum, detail: det, life: 3000 })
  } catch {
    // Toast optional
  }
}

export function useApprovalDetail() {
  const route = useRoute()
  const router = useRouter()
  const toast = useAppToast()
  const store = useRequestStore()
  const refs = storeToRefs(store)
  const request = refs.currentRequest

  const isSubmitting = ref(false)
  const approverCommentHtml = ref('')
  const commentError = ref<string | null>(null)

  const requestId = computed((): string => String(route.params.id || ''))
  const activeStage = computed(() => request.value?.stages.find((s) => s.status === 'Active'))
  const state = useApprovalState(request, activeStage)
  const selectedConcernTarget = useConcernTargetSelection(
    request,
    activeStage,
    state.concernAssigneeOptions,
  )

  onMounted(() => {
    if (requestId.value) void store.loadRequest(requestId.value)
  })

  const actions = useApprovalActions({
    request,
    isSubmitting,
    approverCommentHtml,
    commentError,
    selectedConcernTarget,
    concernAssigneeOptions: state.concernAssigneeOptions,
    store,
    showToast: (s, sum, d) => showToastSafe(toast, s, sum, d),
  })

  return {
    request,
    loading: refs.currentLoading,
    isSubmitting,
    error: refs.currentError,
    approverCommentHtml,
    commentError,
    selectedConcernTarget,
    activeStage,
    navigateBack: () => router.push('/approvals'),
    ...state,
    ...actions,
  }
}
