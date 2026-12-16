import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { approvalService } from '@/modules/request-management/services/approvalService'
import { requestService } from '@/modules/request-management/services/requestService'
import { getApiErrorMessage } from '@/modules/request-management/utils/apiError'
import type { ApprovalActionPayload } from '@/modules/request-management/types/request.api.types'
import type {
  CreateRequestDto,
  PagedRequests,
  RequestDto,
  RequestListQuery,
} from '@/modules/request-management/types/request.types'

function createPagedList(
  fetchPage: (query: RequestListQuery) => Promise<PagedRequests>,
  fallbackError: string,
) {
  const rows = shallowRef<RequestDto[]>([])
  const total = ref(0)
  const loading = ref(false)
  const error = ref<string | null>(null)
  // Only the newest call may publish its result; earlier responses are stale
  let latestCall = 0

  const load = async (query: RequestListQuery): Promise<void> => {
    const call = ++latestCall
    loading.value = true
    error.value = null
    try {
      const page = await fetchPage(query)
      if (call !== latestCall) return
      rows.value = page.items
      total.value = page.totalRecords
    } catch (err) {
      if (call !== latestCall) return
      console.error(fallbackError, err)
      rows.value = []
      total.value = 0
      error.value = getApiErrorMessage(err, fallbackError)
    } finally {
      if (call === latestCall) loading.value = false
    }
  }

  return { rows, total, loading, error, load }
}

function createCurrentRequest() {
  const request = ref<RequestDto | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let latestCall = 0
  // Set by an update, whose response is already the latest details
  let freshId: string | null = null

  const load = async (id: string): Promise<void> => {
    const call = ++latestCall
    freshId = null
    if (request.value?.id !== id) request.value = null
    loading.value = true
    error.value = null
    try {
      const loaded = await requestService.getRequestById(id)
      if (call === latestCall) request.value = loaded
    } catch (err) {
      if (call !== latestCall) return
      console.error('Failed to load request details', err)
      request.value = null
      error.value = getApiErrorMessage(err, 'Failed to load request details.')
    } finally {
      if (call === latestCall) loading.value = false
    }
  }

  /** Loads the details, unless an update has just returned them. */
  const open = async (id: string): Promise<void> => {
    if (freshId !== id || request.value?.id !== id) return load(id)
    freshId = null
  }

  /** Publishes a mutation's result, superseding any in-flight load, which holds older data. */
  const publish = (next: RequestDto | null): void => {
    latestCall++
    freshId = null
    loading.value = false
    error.value = null
    request.value = next
  }

  const markFresh = (id: string): void => {
    freshId = id
  }

  return { request, loading, error, load, open, publish, markFresh }
}

/** Every mutation rejects on failure, so the caller can show the API's message and reload. */
function createMutations(current: ReturnType<typeof createCurrentRequest>) {
  const submitAction = async (id: string, payload: ApprovalActionPayload): Promise<RequestDto> => {
    const updated = await approvalService.submitAction(id, payload)
    current.publish(updated)
    return updated
  }

  const updateRequest = async (id: string, dto: CreateRequestDto): Promise<RequestDto> => {
    const updated = await requestService.updateRequest(id, dto)
    current.publish(updated)
    current.markFresh(updated.id)
    return updated
  }

  const deleteRequest = async (id: string): Promise<void> => {
    await requestService.deleteRequest(id)
    current.publish(null)
  }

  return { submitAction, updateRequest, deleteRequest }
}

export const useRequestStore = defineStore('requestManagement', () => {
  const myRequests = createPagedList(
    (query) => requestService.getMyRequests(query),
    'Failed to load requests.',
  )
  const assignedApprovals = createPagedList(
    (query) => approvalService.getAssignedApprovals(query),
    'Failed to load approvals.',
  )
  const current = createCurrentRequest()

  return {
    requests: myRequests.rows,
    requestsTotal: myRequests.total,
    requestsLoading: myRequests.loading,
    requestsError: myRequests.error,
    loadMyRequests: myRequests.load,
    approvals: assignedApprovals.rows,
    approvalsTotal: assignedApprovals.total,
    approvalsLoading: assignedApprovals.loading,
    approvalsError: assignedApprovals.error,
    loadAssignedApprovals: assignedApprovals.load,
    currentRequest: current.request,
    currentLoading: current.loading,
    currentError: current.error,
    loadRequest: current.load,
    openRequest: current.open,
    ...createMutations(current),
  }
})
