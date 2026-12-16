import { approvalApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type {
  ApprovalActionPayload,
  ApprovalRequestDetailsDto,
  AssignedApprovalListDto,
} from '@/modules/request-management/types/request.api.types'
import type {
  PagedRequests,
  RequestDto,
  RequestListQuery,
} from '@/modules/request-management/types/request.types'
import { toAssignedRow, toRequestView } from '@/modules/request-management/utils/requestMapper'
import { toQueryBody, unwrap } from './requestService'

export const approvalService = {
  async getAssignedApprovals(query: RequestListQuery): Promise<PagedRequests> {
    const { data } = await approvalApi.post<ApiResponse<AssignedApprovalListDto[]>>(
      `/assigned/pagination`,
      toQueryBody(query),
    )
    const rows = unwrap(data, 'Failed to load approvals.')
    return { items: rows.map(toAssignedRow), totalRecords: data.totalRecords ?? rows.length }
  },

  /** Every action returns the updated request, so callers never need to refetch it. */
  async submitAction(id: string, payload: ApprovalActionPayload): Promise<RequestDto> {
    const { data } = await approvalApi.post<ApiResponse<ApprovalRequestDetailsDto>>(
      `/${encodeURIComponent(id)}/action`,
      payload,
    )
    return toRequestView(unwrap(data, 'The action could not be completed.'))
  },
}
