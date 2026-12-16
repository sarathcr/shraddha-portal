import type { RowData } from '@/shared/types/baseTable.model'
import type {
  ApiRequestKind,
  CancellationRequestDto,
  ConcernRecipientDto,
  FundTransferDetailsDto,
  WorkflowAction,
} from './request.api.types'

export type { WorkflowAction, FundTransferDetailsDto } from './request.api.types'

export type RequestStatus = 'Pending' | 'Approved' | 'Cancelled' | 'ConcernRaised'

export type StageStatus = 'Upcoming' | 'Active' | 'Completed' | 'ConcernRaised' | 'Cancelled'

export type ActionType =
  | 'Submitted'
  | 'Approved'
  | 'Cancelled'
  | 'ConcernRaised'
  | 'ConcernResolved'
  | 'ApprovalRevoked'
  | 'Updated'
  | 'CancellationRequested'
  | 'CancellationApproved'
  | 'CancellationRejected'

export interface ApproverUser {
  userId: number
  name: string
  email: string
  department: string
  /** Roles held by the user, in API order */
  roles?: { id: number; roleName: string }[]
}

export interface ApprovalStageDto {
  id: string
  sequence: number
  title: string
  approverUserId: number
  approverName: string
  approverEmail: string
  status: StageStatus
  actionDate?: string | null
  comment?: string | null
}

export interface ApprovalHistoryDto {
  id: string
  stageSequence: number
  stageTitle: string
  actorName: string
  actorEmail: string
  action: ActionType
  comment?: string | null
  timestamp: string
  /** The performer's roles, in API order */
  roles?: { id: number; roleName: string }[]
}

export type ConcernRecipient = ConcernRecipientDto

export type CancellationRequest = CancellationRequestDto

/** Event logistics as the API reports them: wall-clock values with no time zone. */
export interface RequestLogisticsView {
  venue: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
}

export interface RequestDto extends RowData {
  /** Present only on the details of requests that carry event logistics */
  logistics?: RequestLogisticsView
  /** Present only on details */
  requestTypeId?: number
  /** `FundTransfer` for a request raised by Fund Collection (details and Approvals rows) */
  requestKind?: ApiRequestKind
  /** The transfer of a Fund Transfer request; present only on its details */
  fundTransfer?: FundTransferDetailsDto
  /** Absent while the API does not support edit and delete */
  canEdit?: boolean
  canDelete?: boolean
  id: string
  title: string
  descriptionHtml: string
  createdBy: string
  creatorEmail: string
  createdAt: string
  status: RequestStatus
  currentStageSequence: number
  /** Who must act next; empty on details when no one does */
  currentApproverName: string
  currentApproverEmail: string
  concernRecipient: ConcernRecipient | null
  /** `null` when there is none, and always on list rows */
  cancellation: CancellationRequest | null
  availableActions: WorkflowAction[]
  stages: ApprovalStageDto[]
  history: ApprovalHistoryDto[]
}

export interface CreateStagePayload {
  sequence: number
  title: string
  /** `null` until an approver is picked for a newly added stage. */
  approverUserId: number | null
  approverName: string
  approverEmail: string
}

export interface EventLogisticsDto {
  venue: string
  startAt: Date
  endAt: Date
}

export interface CreateRequestDto {
  title: string
  descriptionHtml: string
  requestTypeId: number
  /** Set only for request types that require event logistics */
  logistics?: EventLogisticsDto
  stages: CreateStagePayload[]
}

export interface DefaultFlow {
  stageName: string
  president: ApproverUser
}

export interface RequestListQuery {
  pageNumber: number
  pageSize: number
  filterMap: Record<string, string>
}

export interface PagedRequests {
  items: RequestDto[]
  totalRecords: number
}
