/**
 * Wire types for the `approval-workflow` contract (`/approvals/*`).
 * The UI works with the view types in `request.types.ts`; `requestMapper` converts between them.
 */

export type WorkflowAction =
  | 'Approve'
  | 'Cancel'
  | 'RaiseConcern'
  | 'ResolveConcern'
  | 'RevokeApproval'
  | 'ApproveCancellation'
  | 'RejectCancellation'

export type ApiRequestStatus = 'Pending' | 'Approved' | 'Cancelled' | 'ConcernRaised'

export type ApiStageStatus = 'Pending' | 'Approved' | 'Cancelled' | 'ConcernRaised'

export type ApiHistoryAction =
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

export interface ConcernRecipientDto {
  userId: number
  name: string
  email: string
  isRequester: boolean
}

export type CancellationStatus = 'Pending' | 'Approved' | 'Rejected'

/** An approver's request to cancel, which the request's creator approves or rejects. */
export interface CancellationRequestDto {
  id: number
  status: CancellationStatus
  stageOrder: number
  stageName: string
  requestedByUserId: number
  requestedByName: string
  requestedByEmail: string
  /** Rich-text HTML, non-empty */
  reason: string
  requestedAt: string
  reviewerUserId: number
  reviewerName: string
  reviewerEmail: string
  reviewComment: string | null
  reviewedAt: string | null
}

export interface ApprovalStageApiDto {
  stageOrder: number
  stageName: string
  approverUserId: number
  approverName: string
  approverEmail: string
  status: ApiStageStatus
  isCurrent: boolean
  actionDate: string | null
  actionMessage: string | null
}

/** A role held by the performer of a history entry */
export interface PerformedByRoleDto {
  id: number
  roleName: string
}

export interface ApprovalHistoryApiDto {
  id: number
  stageOrder: number
  stageName: string
  performedByUserId: number
  performedByName: string
  performedByEmail: string
  action: ApiHistoryAction
  message: string | null
  actionDate: string
  /** Roles the performer holds; absent or null on older responses */
  performedByRoles?: PerformedByRoleDto[] | null
}

/** A request raised by Fund Collection, not created by users */
export type ApiRequestKind = 'FundTransfer'

/** The transfer behind a Fund Transfer request, as the approval page shows it */
export interface FundTransferDetailsDto {
  fundGroupName: string
  coordinatorName: string
  collectionKind: 'monthly' | 'voluntary'
  /** `November 2026`, or the voluntary contribution's name */
  collectionLabel: string
  committeeYear: string
  /** INR */
  amount: number
  paidCount: number
  memberCount: number
  transferredByName: string
  /** ISO 8601 */
  transferredOn: string
  screenshotName: string
  screenshotUrl: string
  /** The fund group's current transfer status */
  transferStatus: 'not-transferred' | 'awaiting-approval' | 'transferred'
}

export interface ApprovalRequestDetailsDto {
  id: number
  title: string
  description: string
  status: ApiRequestStatus
  currentStageOrder: number
  createdByUserId: number
  createdByName: string
  createdByEmail: string
  createdAt: string
  completedAt: string | null
  requestTypeId?: number
  /** Whether the caller may edit or delete; absent until the backend supports both */
  canEdit?: boolean
  canDelete?: boolean
  /** Logistics are null or absent for request types that do not require them */
  venue?: string | null
  startDate?: string | null
  endDate?: string | null
  startTime?: string | null
  endTime?: string | null
  concernRecipient: ConcernRecipientDto | null
  /** The latest cancellation request; absent until the backend supports them */
  cancellation?: CancellationRequestDto | null
  /** Set on a Fund Transfer request, which shows this instead of its description */
  fundTransfer?: FundTransferDetailsDto | null
  availableActions: WorkflowAction[]
  stages: ApprovalStageApiDto[]
  history: ApprovalHistoryApiDto[]
}

export interface MyRequestListDto {
  id: number
  title: string
  descriptionPreview: string
  createdByName: string
  createdByEmail: string
  createdAt: string
  status: ApiRequestStatus
  currentStageOrder: number
  currentStageName: string | null
  currentApproverName: string | null
  currentApproverEmail: string | null
  canEdit?: boolean
  canDelete?: boolean
}

export interface AssignedApprovalListDto {
  id: number
  title: string
  descriptionPreview: string
  requestByName: string
  requestByEmail: string
  submittedDate: string
  status: ApiRequestStatus
  stageOrder: number
  stageName: string
  /** `FundTransfer` for a request raised by Fund Collection; absent otherwise */
  requestKind?: ApiRequestKind | null
}

export interface PresidentDto {
  userId: number
  name: string
  email: string
  role?: string
}

export interface DefaultFlowStageDto {
  stageOrder: number
  stageName: string
  userId?: number
  roleRequired?: string
  isFixed: boolean
}

export interface DefaultFlowDto {
  president: PresidentDto | null
  defaultStages?: DefaultFlowStageDto[]
}

export interface CreateRequestApiPayload {
  title: string
  description: string
  requestTypeId: number
  stages: { stageOrder: number; stageName: string; approverUserId: number }[]
  /** The five logistics properties are all present when the type requires them, otherwise absent */
  venue?: string
  /** `YYYY-MM-DD` */
  startDate?: string
  endDate?: string
  /** `HH:mm:ss` */
  startTime?: string
  endTime?: string
}

export interface DeleteRequestResultDto {
  id: number
}

export interface CreateRequestResultDto {
  id: number
  status: ApiRequestStatus
}

export interface ApprovalActionPayload {
  action: WorkflowAction
  message?: string
  targetStageOrder?: number
  targetRequester?: boolean
}

export interface ListQueryBody {
  pagination: { pageNumber: number; pageSize: number }
  filterMap: Record<string, string>
}
