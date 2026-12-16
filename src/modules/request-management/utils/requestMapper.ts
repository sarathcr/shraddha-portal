import type {
  ApprovalHistoryApiDto,
  ApprovalRequestDetailsDto,
  ApprovalStageApiDto,
  AssignedApprovalListDto,
  CreateRequestApiPayload,
  MyRequestListDto,
} from '../types/request.api.types'
import type {
  ApprovalHistoryDto,
  ApprovalStageDto,
  CreateRequestDto,
  EventLogisticsDto,
  RequestDto,
  RequestLogisticsView,
  RequestStatus,
  StageStatus,
} from '../types/request.types'
import type { HistoryEntry } from '@/shared/types/history.types'
import { getRoleLabel } from './roleLabel'
import { formatDateForAPI, formatTimeForAPI } from '@/shared/utils/dateUtils'
import { isRichTextEmpty, richTextToPlain } from './richText'

/** Converts between the API contract and the view model (design Decision 4). */

export function toStageStatus(
  stage: Pick<ApprovalStageApiDto, 'status' | 'isCurrent'>,
): StageStatus {
  if (stage.status === 'Cancelled') return 'Cancelled'
  // Checked before Approved: an approved stage receiving a concern is active again
  if (stage.isCurrent) return 'Active'
  if (stage.status === 'Approved') return 'Completed'
  if (stage.status === 'ConcernRaised') return 'ConcernRaised'
  return 'Upcoming'
}

export function toStageView(stage: ApprovalStageApiDto, requestId: number): ApprovalStageDto {
  return {
    id: `stage-${requestId}-${stage.stageOrder}`,
    sequence: stage.stageOrder,
    title: stage.stageName,
    approverUserId: stage.approverUserId,
    approverName: stage.approverName,
    approverEmail: stage.approverEmail,
    status: toStageStatus(stage),
    actionDate: stage.actionDate,
    comment: stage.actionMessage,
  }
}

export function toHistoryView(item: ApprovalHistoryApiDto): ApprovalHistoryDto {
  return {
    id: String(item.id),
    stageSequence: item.stageOrder,
    stageTitle: item.stageName,
    actorName: item.performedByName,
    actorEmail: item.performedByEmail,
    action: item.action,
    comment: item.message,
    timestamp: item.actionDate,
    roles: item.performedByRoles ?? [],
  }
}

/** The labels the screens show once a workflow has no one left to act. */
function concludedAssignee(status: RequestStatus): string {
  if (status === 'Approved') return 'Completed'
  return status === 'Cancelled' ? 'Cancelled' : ''
}

/**
 * Who must act next on an open request: the reviewer of a pending cancellation, otherwise the
 * concern recipient, otherwise the current stage's approver. Concluded requests have no one.
 */
function currentAssignee(dto: ApprovalRequestDetailsDto): { name: string; email: string } {
  const none = { name: '', email: '' }
  if (dto.status === 'Approved' || dto.status === 'Cancelled') return none
  const { cancellation } = dto
  if (cancellation?.status === 'Pending') {
    return { name: cancellation.reviewerName, email: cancellation.reviewerEmail }
  }
  if (dto.concernRecipient) return dto.concernRecipient
  const current = dto.stages.find((s) => s.isCurrent)
  return current ? { name: current.approverName, email: current.approverEmail } : none
}

// The pseudo-stages the API records before the approval workflow starts
const NON_APPROVAL_STAGES = new Set(['submission', 'update'])

/** "Stage 2 · HR Review" for a real approval stage, or '' for submission and edits. */
function stageLabel(item: ApprovalHistoryDto): string {
  const title = (item.stageTitle ?? '').trim()
  if (!item.stageSequence || !title || NON_APPROVAL_STAGES.has(title.toLowerCase())) return ''
  return `Stage ${item.stageSequence} · ${title}`
}

const at = (stage: string): string => (stage ? ` at ${stage}` : '')

/** A sentence saying what happened, instead of the bare action name. */
function historyTitle(item: ApprovalHistoryDto): string {
  const stage = stageLabel(item)
  switch (item.action) {
    case 'Submitted':
      return 'Submitted the request for approval'
    case 'Updated':
      return 'Edited the request'
    case 'Approved':
      return `Approved${at(stage)}`
    case 'ConcernRaised':
      return `Raised a concern${at(stage)}`
    case 'ConcernResolved':
      return 'Responded to the concern and continued the flow'
    case 'Cancelled':
      return 'Cancelled the request'
    case 'ApprovalRevoked':
      return `Revoked the approval${at(stage)}`
    case 'CancellationRequested':
      return 'Requested to cancel the request'
    case 'CancellationApproved':
      return 'Approved the cancellation'
    case 'CancellationRejected':
      return 'Rejected the cancellation; the flow continues'
    default:
      return stage ? `${item.action}${at(stage)}` : item.action
  }
}

// Text the API writes on its own; the headline already says it, so it is not repeated
const AUTOMATIC_MESSAGES = new Set(['request created and submitted for review'])

const isAutomaticMessage = (html?: string | null): boolean =>
  AUTOMATIC_MESSAGES.has(richTextToPlain(html).toLowerCase().replace(/\.$/, ''))

/**
 * Converts request history to the shared `HistoryTimeline` entry, newest first, one entry per
 * action, as readable sentences: a headline with the approval stage, the performer's roles (see
 * `getRoleLabel`) as `meta` unless they only repeat the name, and the comment as the description.
 */
export function toHistoryEntries({ history }: Pick<RequestDto, 'history'>): HistoryEntry[] {
  return history
    .map((item): HistoryEntry => {
      const roleLabel = getRoleLabel(item.roles)
      const meta =
        roleLabel && roleLabel.toLowerCase() !== item.actorName.trim().toLowerCase()
          ? roleLabel
          : undefined
      const description =
        !isRichTextEmpty(item.comment) && !isAutomaticMessage(item.comment)
          ? item.comment!
          : undefined
      return {
        id: item.id,
        action: item.action,
        title: historyTitle(item),
        user: item.actorName,
        date: item.timestamp,
        ...(meta && { meta }),
        ...(description && { description }),
      }
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

function toLogisticsView(dto: ApprovalRequestDetailsDto): RequestLogisticsView | undefined {
  if (!dto.venue && !dto.startDate && !dto.endDate) return undefined
  return {
    venue: dto.venue ?? '',
    startDate: dto.startDate ?? '',
    startTime: dto.startTime ?? '',
    endDate: dto.endDate ?? '',
    endTime: dto.endTime ?? '',
  }
}

/** The API's flags as sent; an absent flag stays absent, which keeps the placeholder. */
function toPermissions({ canEdit, canDelete }: { canEdit?: boolean; canDelete?: boolean }) {
  return {
    ...(typeof canEdit === 'boolean' && { canEdit }),
    ...(typeof canDelete === 'boolean' && { canDelete }),
  }
}

export function toRequestView(dto: ApprovalRequestDetailsDto): RequestDto {
  const assignee = currentAssignee(dto)
  const logistics = toLogisticsView(dto)
  return {
    ...(logistics && { logistics }),
    ...(typeof dto.requestTypeId === 'number' && { requestTypeId: dto.requestTypeId }),
    ...(dto.fundTransfer && {
      requestKind: 'FundTransfer' as const,
      fundTransfer: { ...dto.fundTransfer },
    }),
    ...toPermissions(dto),
    id: String(dto.id),
    title: dto.title,
    descriptionHtml: dto.description,
    createdBy: dto.createdByName,
    creatorEmail: dto.createdByEmail,
    createdAt: dto.createdAt,
    status: dto.status,
    currentStageSequence: dto.currentStageOrder,
    currentApproverName: assignee.name,
    currentApproverEmail: assignee.email,
    concernRecipient: dto.concernRecipient ?? null,
    cancellation: dto.cancellation ?? null,
    availableActions: dto.availableActions ?? [],
    stages: dto.stages.map((s) => toStageView(s, dto.id)),
    history: (dto.history ?? []).map(toHistoryView),
  }
}

export function toMyRequestRow(dto: MyRequestListDto): RequestDto {
  return {
    ...toPermissions(dto),
    id: String(dto.id),
    title: dto.title,
    descriptionHtml: dto.descriptionPreview,
    createdBy: dto.createdByName,
    creatorEmail: dto.createdByEmail,
    createdAt: dto.createdAt,
    status: dto.status,
    currentStageSequence: dto.currentStageOrder,
    currentApproverName: dto.currentApproverName ?? concludedAssignee(dto.status),
    currentApproverEmail: dto.currentApproverEmail ?? '',
    concernRecipient: null,
    cancellation: null,
    availableActions: [],
    stages: [],
    history: [],
  }
}

/**
 * List rows carry only the caller's stage. Open requests expose it as the row's active stage,
 * which the approval card (`toApprovalCard`) reads for its badge.
 */
export function toAssignedRow(dto: AssignedApprovalListDto): RequestDto {
  const isOpen = dto.status === 'Pending' || dto.status === 'ConcernRaised'
  return {
    ...(dto.requestKind && { requestKind: dto.requestKind }),
    id: String(dto.id),
    title: dto.title,
    descriptionHtml: dto.descriptionPreview,
    createdBy: dto.requestByName,
    creatorEmail: dto.requestByEmail,
    createdAt: dto.submittedDate,
    status: dto.status,
    currentStageSequence: dto.stageOrder,
    currentApproverName: '',
    currentApproverEmail: '',
    concernRecipient: null,
    cancellation: null,
    availableActions: [],
    stages: isOpen
      ? [
          {
            id: `stage-${dto.id}-${dto.stageOrder}`,
            sequence: dto.stageOrder,
            title: dto.stageName,
            approverUserId: 0,
            approverName: '',
            approverEmail: '',
            status: 'Active',
          },
        ]
      : [],
    history: [],
  }
}

function toLogisticsPayload({ venue, startAt, endAt }: EventLogisticsDto) {
  return {
    venue: venue.trim(),
    startDate: formatDateForAPI(startAt),
    endDate: formatDateForAPI(endAt),
    startTime: formatTimeForAPI(startAt),
    endTime: formatTimeForAPI(endAt),
  }
}

export function toCreatePayload(request: CreateRequestDto): CreateRequestApiPayload {
  return {
    title: request.title,
    description: request.descriptionHtml,
    requestTypeId: request.requestTypeId,
    ...(request.logistics && toLogisticsPayload(request.logistics)),
    stages: request.stages.map((s) => ({
      stageOrder: s.sequence,
      stageName: s.title,
      approverUserId: s.approverUserId as number,
    })),
  }
}
