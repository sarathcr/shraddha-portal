import type { ApprovalActionPayload } from '@/modules/request-management/types/request.api.types'
import {
  appendHistory,
  currentStage,
  hasText,
  MockRuleError,
  type MockCaller,
} from './requestRuleShared'
import type { MockApprovalRecord, MockStageRecord } from './requestSeedData'

/** The cancellation request: raised by an approver, then approved or rejected by the creator. */

/** The request, its stages and any open concern stay as they are until the creator reviews. */
export function createCancellation(
  record: MockApprovalRecord,
  caller: MockCaller,
  reason: string,
  now: string,
): void {
  const stage = currentStage(record) as MockStageRecord
  record.cancellation = {
    id: (record.cancellation?.id ?? 0) + 1,
    status: 'Pending',
    stageOrder: stage.stageOrder,
    stageName: stage.stageName,
    requestedByUserId: caller.userId,
    requestedByName: caller.name,
    requestedByEmail: caller.email,
    reason,
    requestedAt: now,
    reviewerUserId: record.createdByUserId,
    reviewerName: record.createdByName,
    reviewerEmail: record.createdByEmail,
    reviewComment: null,
    reviewedAt: null,
  }
  appendHistory(record, stage, caller, 'CancellationRequested', reason, now)
}

/** Records the creator's decision and returns the stage that asked for the cancellation. */
function reviewCancellation(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  status: 'Approved' | 'Rejected',
  now: string,
): MockStageRecord {
  if (record.createdByUserId !== caller.userId) {
    throw new MockRuleError(403, 'Only the requester can review this cancellation.')
  }
  const cancellation = record.cancellation
  if (cancellation?.status !== 'Pending') {
    throw new MockRuleError(422, 'This request has no pending cancellation.')
  }
  if (!hasText(payload.message)) {
    throw new MockRuleError(422, 'A comment is required.')
  }
  cancellation.status = status
  cancellation.reviewComment = payload.message as string
  cancellation.reviewedAt = now
  return record.stages.find((s) => s.stageOrder === cancellation.stageOrder) as MockStageRecord
}

export function applyApproveCancellation(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  const stage = reviewCancellation(record, caller, payload, 'Approved', now)
  stage.status = 'Cancelled'
  stage.actionDate = now
  stage.actionMessage = record.cancellation!.reason
  record.status = 'Cancelled'
  record.currentStageOrder = stage.stageOrder
  record.completedAt = now
  record.concern = null
  appendHistory(record, stage, caller, 'CancellationApproved', payload.message as string, now)
}

export function applyRejectCancellation(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  const stage = reviewCancellation(record, caller, payload, 'Rejected', now)
  appendHistory(record, stage, caller, 'CancellationRejected', payload.message as string, now)
}
