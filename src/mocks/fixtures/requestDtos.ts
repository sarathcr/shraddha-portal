import type {
  ApprovalRequestDetailsDto,
  AssignedApprovalListDto,
  ConcernRecipientDto,
  MyRequestListDto,
} from '@/modules/request-management/types/request.api.types'
import { getAvailableActions, type MockCaller } from './requestRules'
import { describeFundTransfer } from './requestRuleShared'
import type { MockApprovalRecord, MockStageRecord } from './requestSeedData'

/** Builds the `approval-workflow` response DTOs from stored records. */

const isCurrentStage = (record: MockApprovalRecord, stage: MockStageRecord): boolean => {
  if (stage.stageOrder !== record.currentStageOrder) return false
  if (record.status === 'Pending') return true
  return record.status === 'ConcernRaised' && !record.concern?.targetIsRequester
}

function toConcernRecipient(record: MockApprovalRecord): ConcernRecipientDto | null {
  const concern = record.concern
  if (!concern) return null
  if (concern.targetIsRequester) {
    return {
      userId: record.createdByUserId,
      name: record.createdByName,
      email: record.createdByEmail,
      isRequester: true,
    }
  }
  const stage = record.stages.find((s) => s.approverUserId === concern.recipientUserId)
  return {
    userId: concern.recipientUserId,
    name: stage?.approverName ?? '',
    email: stage?.approverEmail ?? '',
    isRequester: false,
  }
}

/** Only the creator may edit or delete, in every status; Fund Transfer requests never. */
const toPermissions = (record: MockApprovalRecord, caller: MockCaller) => {
  const isCreator = record.createdByUserId === caller.userId && !record.fundTransfer
  return { canEdit: isCreator, canDelete: isCreator }
}

export function toDetailsDto(
  record: MockApprovalRecord,
  caller: MockCaller,
): ApprovalRequestDetailsDto {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    status: record.status,
    currentStageOrder: record.currentStageOrder,
    createdByUserId: record.createdByUserId,
    createdByName: record.createdByName,
    createdByEmail: record.createdByEmail,
    createdAt: record.createdAt,
    completedAt: record.completedAt,
    requestTypeId: record.requestTypeId,
    ...toPermissions(record, caller),
    ...(record.venue && {
      venue: record.venue,
      startDate: record.startDate,
      endDate: record.endDate,
      startTime: record.startTime,
      endTime: record.endTime,
    }),
    concernRecipient: toConcernRecipient(record),
    cancellation: record.cancellation ? { ...record.cancellation } : null,
    ...(record.fundTransfer && { fundTransfer: describeFundTransfer(record) }),
    availableActions: getAvailableActions(record, caller),
    stages: record.stages.map((s) => ({ ...s, isCurrent: isCurrentStage(record, s) })),
    history: record.history.map((h) => ({ ...h })),
  }
}

const preview = (html: string): string => {
  const text = html.replace(/<[^>]*>/g, '').trim()
  return text.length > 130 ? `${text.slice(0, 130)}...` : text
}

export function toMyRequestRow(record: MockApprovalRecord, caller: MockCaller): MyRequestListDto {
  const stage = isCurrentStage(record, record.stages[record.currentStageOrder - 1]!)
    ? record.stages[record.currentStageOrder - 1]
    : undefined
  // A pending cancellation waits on the creator, ahead of any concern recipient or stage
  const pending = record.cancellation?.status === 'Pending' ? record.cancellation : null
  const recipient = toConcernRecipient(record)
  const assignee = pending
    ? { name: pending.reviewerName, email: pending.reviewerEmail }
    : recipient
  return {
    ...toPermissions(record, caller),
    id: record.id,
    title: record.title,
    descriptionPreview: preview(record.description),
    createdByName: record.createdByName,
    createdByEmail: record.createdByEmail,
    createdAt: record.createdAt,
    status: record.status,
    currentStageOrder: record.currentStageOrder,
    currentStageName: stage?.stageName ?? null,
    currentApproverName: assignee?.name ?? stage?.approverName ?? null,
    currentApproverEmail: assignee?.email ?? stage?.approverEmail ?? null,
  }
}

export function toAssignedRow(
  record: MockApprovalRecord,
  caller: MockCaller,
): AssignedApprovalListDto {
  // Open requests report where the workflow is now; concluded ones, the caller's own stage
  const isOpen = record.status === 'Pending' || record.status === 'ConcernRaised'
  const own = record.stages.find((s) => s.approverUserId === caller.userId)
  const current = record.stages[record.currentStageOrder - 1]!
  const stage = isOpen ? current : (own ?? current)
  return {
    ...(record.fundTransfer && { requestKind: 'FundTransfer' as const }),
    id: record.id,
    title: record.title,
    descriptionPreview: preview(record.description),
    requestByName: record.createdByName,
    requestByEmail: record.createdByEmail,
    submittedDate: record.createdAt,
    status: record.status,
    stageOrder: stage.stageOrder,
    stageName: stage.stageName,
  }
}
