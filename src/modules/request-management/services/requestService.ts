import { isSuperAdminAccount } from '@/shared/utils/roleBadge'
import { approvalApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type {
  ApprovalRequestDetailsDto,
  CreateRequestResultDto,
  DefaultFlowDto,
  DeleteRequestResultDto,
  ListQueryBody,
  MyRequestListDto,
} from '@/modules/request-management/types/request.api.types'
import type {
  ApproverUser,
  CreateRequestDto,
  DefaultFlow,
  PagedRequests,
  RequestDto,
  RequestListQuery,
} from '@/modules/request-management/types/request.types'
import {
  toCreatePayload,
  toMyRequestRow,
  toRequestView,
} from '@/modules/request-management/utils/requestMapper'

/** Returns the payload of an API envelope, treating `succeeded: false` as a failure. */
export function unwrap<T>(body: ApiResponse<T>, fallback: string): T {
  if (body.succeeded === false || body.data === undefined || body.data === null) {
    throw new Error(body.message || fallback)
  }
  return body.data
}

export const toQueryBody = (query: RequestListQuery): ListQueryBody => ({
  pagination: { pageNumber: query.pageNumber, pageSize: query.pageSize },
  filterMap: query.filterMap,
})

export const requestService = {
  async getMyRequests(query: RequestListQuery): Promise<PagedRequests> {
    const { data } = await approvalApi.post<ApiResponse<MyRequestListDto[]>>(
      `/requests/my-requests/pagination`,
      toQueryBody(query),
    )
    const rows = unwrap(data, 'Failed to load requests.')
    return { items: rows.map(toMyRequestRow), totalRecords: data.totalRecords ?? rows.length }
  },

  async getRequestById(id: string): Promise<RequestDto> {
    const { data } = await approvalApi.get<ApiResponse<ApprovalRequestDetailsDto>>(
      `/requests/${encodeURIComponent(id)}`,
    )
    return toRequestView(unwrap(data, 'Failed to load the request.'))
  },

  async createRequest(request: CreateRequestDto): Promise<CreateRequestResultDto> {
    const { data } = await approvalApi.post<ApiResponse<CreateRequestResultDto>>(
      `/requests`,
      toCreatePayload(request),
    )
    return unwrap(data, 'Failed to submit the request.')
  },

  async updateRequest(id: string, request: CreateRequestDto): Promise<RequestDto> {
    const { data } = await approvalApi.put<ApiResponse<ApprovalRequestDetailsDto>>(
      `/requests/${encodeURIComponent(id)}`,
      toCreatePayload(request),
    )
    return toRequestView(unwrap(data, 'Failed to update request. Please try again.'))
  },

  async deleteRequest(id: string): Promise<void> {
    const { data } = await approvalApi.delete<ApiResponse<DeleteRequestResultDto>>(
      `/requests/${encodeURIComponent(id)}`,
    )
    unwrap(data, 'Failed to delete request. Please try again.')
  },

  /** Resolves to `null` when the API reports no active Committee President. */
  async getDefaultFlow(): Promise<DefaultFlow | null> {
    const { data } = await approvalApi.get<ApiResponse<DefaultFlowDto>>(`/default-flow`)
    const flow = unwrap(data, 'Failed to load the default approval flow.')
    if (!flow.president) return null
    const firstStage = flow.defaultStages?.find((s) => s.stageOrder === 1)
    return {
      stageName: firstStage?.stageName ?? 'Committee President',
      president: {
        userId: flow.president.userId,
        name: flow.president.name,
        email: flow.president.email,
        department: flow.president.role ?? '',
      },
    }
  },

  /** Eligible approvers, without Super Admins: they cannot be picked for an approval flow */
  async searchApprovers(search?: string): Promise<ApproverUser[]> {
    // In the URL rather than axios `params`, which the mock interceptor cannot see
    const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
    const { data } = await approvalApi.get<ApiResponse<ApproverUser[]>>(
      `/eligible-approvers${query}`,
    )
    const approvers = unwrap(data, 'Failed to search approvers.')
    return approvers.filter(
      ({ userId, roles }) =>
        !isSuperAdminAccount(
          userId,
          (roles ?? []).map((role) => role.roleName),
        ),
    )
  },
}
