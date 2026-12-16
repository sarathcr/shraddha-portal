import type {
  ApprovalActionPayload,
  WorkflowAction,
} from '@/modules/request-management/types/request.api.types'
import {
  applyApproveCancellation,
  applyRejectCancellation,
  createCancellation,
} from './requestCancellationRules'
import {
  appendHistory,
  currentStage,
  hasText,
  isCancellationPending,
  isFundTransfer,
  MockRuleError,
  type MockCaller,
} from './requestRuleShared'
import type { MockApprovalRecord, MockStageRecord } from './requestSeedData'

/**
 * Mock mirror of the `approval-workflow` state engine: same transitions, status codes and
 * `availableActions` as the backend. Every check runs before any mutation, so a rejected
 * action leaves the record unchanged.
 */

export { MockRuleError, type MockCaller } from './requestRuleShared'

/** The most recently approved stage: the only one that can be taken back, and only by its approver. */
const lastApprovedStage = (record: MockApprovalRecord): MockStageRecord | undefined =>
  record.stages
    .filter((s) => s.status === 'Approved')
    .reduce<
      MockStageRecord | undefined
    >((last, s) => (!last || s.stageOrder > last.stageOrder ? s : last), undefined)

const isConcernRecipient = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  record.concern?.recipientUserId === caller.userId

/** The current stage's approver, on a request that is waiting for a decision. */
const isActiveApprover = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  record.status === 'Pending' &&
  currentStage(record)?.approverUserId === caller.userId &&
  caller.hasApproveReject

/** A stage approver (not the requester) holding an open concern. */
const isStageRecipient = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  record.status === 'ConcernRaised' &&
  !record.concern?.targetIsRequester &&
  isConcernRecipient(record, caller) &&
  caller.hasApproveReject

const canResolve = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  isConcernRecipient(record, caller) &&
  (!!record.concern?.targetIsRequester || caller.hasApproveReject)

/** Any approver can revoke their own approval until the next stage has acted (or after the final one). */
const canRevoke = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  (record.status === 'Approved' || record.status === 'Pending') &&
  lastApprovedStage(record)?.approverUserId === caller.userId &&
  caller.hasApproveReject

export function getAvailableActions(
  record: MockApprovalRecord,
  caller: MockCaller,
): WorkflowAction[] {
  // A pending cancellation pauses the workflow: only the creator has anything to do
  if (isCancellationPending(record)) {
    return record.createdByUserId === caller.userId
      ? ['ApproveCancellation', 'RejectCancellation']
      : []
  }
  if (isFundTransfer(record)) {
    return isActiveApprover(record, caller) ? ['Approve', 'Cancel'] : []
  }
  if (isActiveApprover(record, caller)) return ['Approve', 'Cancel', 'RaiseConcern']
  if (record.status === 'Pending' && canRevoke(record, caller)) return ['RevokeApproval']
  if (record.status === 'ConcernRaised' && canResolve(record, caller)) {
    return record.concern?.targetIsRequester ? ['ResolveConcern'] : ['ResolveConcern', 'Cancel']
  }
  if (record.status === 'Approved' && canRevoke(record, caller)) return ['RevokeApproval']
  return []
}

/** A stage is "reached" once it has acted or the workflow has arrived at it. */
export const isStageReached = (record: MockApprovalRecord, stage: MockStageRecord): boolean =>
  stage.status !== 'Pending' || stage.stageOrder <= record.currentStageOrder

export function canViewRequest(record: MockApprovalRecord, caller: MockCaller): boolean {
  // Only the Treasurer (the single stage) sees a Fund Transfer request, not its creator
  if (isFundTransfer(record)) return record.stages.some((s) => s.approverUserId === caller.userId)
  return (
    record.createdByUserId === caller.userId ||
    isConcernRecipient(record, caller) ||
    record.stages.some((s) => s.approverUserId === caller.userId && isStageReached(record, s))
  )
}

function applyApprove(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  if (record.status !== 'Pending') {
    throw new MockRuleError(422, `A ${record.status} request cannot be approved.`)
  }
  if (!isActiveApprover(record, caller)) {
    throw new MockRuleError(403, 'You are not the active approver for this request.')
  }
  const stage = currentStage(record) as MockStageRecord
  const message = payload.message ?? null
  stage.status = 'Approved'
  stage.actionDate = now
  stage.actionMessage = message
  appendHistory(record, stage, caller, 'Approved', message, now)
  if (record.stages.some((s) => s.stageOrder === stage.stageOrder + 1)) {
    record.currentStageOrder = stage.stageOrder + 1
  } else {
    record.status = 'Approved'
    record.completedAt = now
  }
}

function applyCancel(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  if (record.status !== 'Pending' && record.status !== 'ConcernRaised') {
    throw new MockRuleError(422, `A ${record.status} request cannot be cancelled.`)
  }
  if (!isActiveApprover(record, caller) && !isStageRecipient(record, caller)) {
    throw new MockRuleError(403, 'You cannot cancel this request.')
  }
  if (!hasText(payload.message)) {
    throw new MockRuleError(422, 'A cancellation reason is required.')
  }
  if (isFundTransfer(record)) rejectFundTransfer(record, caller, payload.message as string, now)
  else createCancellation(record, caller, payload.message as string, now)
}

/** The Treasurer's rejection concludes a Fund Transfer at once; the requester does not review it */
function rejectFundTransfer(
  record: MockApprovalRecord,
  caller: MockCaller,
  reason: string,
  now: string,
): void {
  const stage = currentStage(record) as MockStageRecord
  stage.status = 'Cancelled'
  stage.actionDate = now
  stage.actionMessage = reason
  record.status = 'Cancelled'
  record.completedAt = now
  appendHistory(record, stage, caller, 'Cancelled', reason, now)
}

/** Validates the routing fields and returns the stage to route to (`null` means the requester). */
function resolveConcernTarget(
  record: MockApprovalRecord,
  raising: MockStageRecord,
  payload: ApprovalActionPayload,
): MockStageRecord | null {
  const { targetStageOrder, targetRequester } = payload
  if (targetRequester && targetStageOrder !== undefined) {
    throw new MockRuleError(422, 'Choose either a stage or the requester, not both.')
  }
  if (targetRequester) return null
  if (targetStageOrder === undefined && raising.stageOrder === 1) return null

  const order = targetStageOrder ?? raising.stageOrder - 1
  const target = record.stages.find((s) => s.stageOrder === order)
  if (!target || order === raising.stageOrder) {
    throw new MockRuleError(422, 'The selected concern recipient is not valid for this request.')
  }
  return target
}

function applyRaiseConcern(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  if (record.status !== 'Pending') {
    throw new MockRuleError(422, `A concern cannot be raised on a ${record.status} request.`)
  }
  if (!isActiveApprover(record, caller)) {
    throw new MockRuleError(403, 'You are not the active approver for this request.')
  }
  if (!hasText(payload.message)) {
    throw new MockRuleError(422, 'A concern reason is required.')
  }
  const raising = currentStage(record) as MockStageRecord
  const target = resolveConcernTarget(record, raising, payload)
  const message = payload.message as string

  raising.status = 'ConcernRaised'
  raising.actionDate = now
  raising.actionMessage = message
  record.status = 'ConcernRaised'
  record.concern = {
    recipientUserId: target?.approverUserId ?? record.createdByUserId,
    targetIsRequester: !target,
    raisedByStageOrder: raising.stageOrder,
  }
  if (target) record.currentStageOrder = target.stageOrder
  appendHistory(record, raising, caller, 'ConcernRaised', message, now)
}

function applyResolveConcern(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  const concern = record.concern
  if (record.status !== 'ConcernRaised' || !concern) {
    throw new MockRuleError(422, 'This request has no open concern.')
  }
  if (!canResolve(record, caller)) {
    throw new MockRuleError(403, 'Only the concern recipient can resolve this concern.')
  }
  if (!hasText(payload.message)) {
    throw new MockRuleError(422, 'Resolution remarks are required.')
  }
  const raising = record.stages.find(
    (s) => s.stageOrder === concern.raisedByStageOrder,
  ) as MockStageRecord
  raising.status = 'Pending'
  raising.actionDate = null
  raising.actionMessage = null
  record.status = 'Pending'
  record.currentStageOrder = raising.stageOrder
  record.concern = null
  appendHistory(record, raising, caller, 'ConcernResolved', payload.message as string, now)
}

function applyRevokeApproval(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string,
): void {
  if (record.status !== 'Approved' && record.status !== 'Pending') {
    throw new MockRuleError(422, `A ${record.status} request cannot be revoked.`)
  }
  if (!canRevoke(record, caller)) {
    throw new MockRuleError(403, 'Only the approver of the latest approved stage can revoke it.')
  }
  if (!hasText(payload.message)) {
    throw new MockRuleError(422, 'A revocation reason is required.')
  }
  const stage = lastApprovedStage(record) as MockStageRecord
  stage.status = 'Pending'
  stage.actionDate = null
  stage.actionMessage = null
  record.status = 'Pending'
  record.completedAt = null
  record.currentStageOrder = stage.stageOrder
  appendHistory(record, stage, caller, 'ApprovalRevoked', payload.message as string, now)
}

const TRANSITIONS = {
  Approve: applyApprove,
  Cancel: applyCancel,
  RaiseConcern: applyRaiseConcern,
  ResolveConcern: applyResolveConcern,
  RevokeApproval: applyRevokeApproval,
  ApproveCancellation: applyApproveCancellation,
  RejectCancellation: applyRejectCancellation,
} as const

const REVIEW_ACTIONS: WorkflowAction[] = ['ApproveCancellation', 'RejectCancellation']

export function applyWorkflowAction(
  record: MockApprovalRecord,
  caller: MockCaller,
  payload: ApprovalActionPayload,
  now: string = new Date().toISOString(),
): void {
  const transition = TRANSITIONS[payload.action]
  if (!transition) throw new MockRuleError(422, `Unknown action: ${String(payload.action)}`)
  if (isFundTransfer(record) && payload.action !== 'Approve' && payload.action !== 'Cancel') {
    throw new MockRuleError(422, 'A Fund Transfer request can only be approved or rejected.')
  }
  if (isCancellationPending(record) && !REVIEW_ACTIONS.includes(payload.action)) {
    throw new MockRuleError(
      422,
      'This request is paused while a cancellation awaits the requester.',
    )
  }
  transition(record, caller, payload, now)
}
