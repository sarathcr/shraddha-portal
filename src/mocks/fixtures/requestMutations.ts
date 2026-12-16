import type { CreateRequestApiPayload } from '@/modules/request-management/types/request.api.types'
import type { ApproverUser } from '@/modules/request-management/types/request.types'
import { toDetailsDto } from './requestDtos'
import { findLogisticsError, pickLogistics } from './requestLogisticsRules'
import {
  failure,
  loadRecords,
  nextRequestId,
  rememberIssuedIds,
  saveRecords,
  success,
  type MockResult,
} from './requestMockStore'
import type { MockCaller } from './requestRules'
import { mockApproverUsers, type MockApprovalRecord } from './requestSeedData'
import { findRequestType } from './requestType.fixture'

/** Creator operations: create, update and delete. Every check runs before any mutation. */

function validateCreate(payload: CreateRequestApiPayload): MockResult | null {
  if (!payload?.title?.trim() || !payload.description?.replace(/<[^>]*>/g, '').trim()) {
    return failure(400, 'Title and description are required.')
  }
  const stages = payload.stages ?? []
  if (stages[0]?.approverUserId !== mockApproverUsers[0]!.userId) {
    return failure(422, 'An active Committee President is required for Stage 1.')
  }
  const ids = stages.map((s) => s.approverUserId)
  if (new Set(ids).size !== ids.length) {
    return failure(400, 'Approvers must be unique across stages.')
  }
  if (ids.some((id) => !mockApproverUsers.some((u) => u.userId === id))) {
    return failure(400, 'Every stage must be assigned to an eligible approver.')
  }
  return null
}

/** The logistics to store (none for other types), or the HTTP 400 the backend would answer. */
function resolveLogistics(payload: CreateRequestApiPayload) {
  const type = findRequestType(payload.requestTypeId)
  if (!type) return { invalid: failure(400, 'A valid request type is required.') }
  if (!type.requiresEventLogistics) return { logistics: {} }
  const message = findLogisticsError(payload)
  if (message) return { invalid: failure(400, message) }
  return { logistics: pickLogistics(payload) }
}

function toStageRecord(stage: CreateRequestApiPayload['stages'][number]) {
  const user = mockApproverUsers.find((u) => u.userId === stage.approverUserId) as ApproverUser
  return {
    stageOrder: stage.stageOrder,
    stageName: stage.stageName,
    approverUserId: user.userId,
    approverName: user.name,
    approverEmail: user.email,
    status: 'Pending' as const,
    actionDate: null,
    actionMessage: null,
  }
}

export function createRequest(payload: CreateRequestApiPayload, caller: MockCaller): MockResult {
  const invalid = validateCreate(payload)
  if (invalid) return invalid
  const resolved = resolveLogistics(payload)
  if (resolved.invalid) return resolved.invalid

  const records = loadRecords()
  const id = nextRequestId()
  const now = new Date().toISOString()
  const record: MockApprovalRecord = {
    id,
    title: payload.title,
    description: payload.description,
    requestTypeId: payload.requestTypeId,
    ...resolved.logistics,
    status: 'Pending',
    currentStageOrder: 1,
    createdByUserId: caller.userId,
    createdByName: caller.name,
    createdByEmail: caller.email,
    createdAt: now,
    completedAt: null,
    concern: null,
    stages: payload.stages.map(toStageRecord),
    history: [
      {
        id: id * 10 + 1,
        stageOrder: 1,
        stageName: 'Submission',
        performedByUserId: caller.userId,
        performedByName: caller.name,
        performedByEmail: caller.email,
        action: 'Submitted',
        message: null,
        actionDate: now,
        performedByRoles: [{ id: 19, roleName: 'Normal User' }],
      },
    ],
  }
  records.unshift(record)
  saveRecords(records)
  return success({ id, status: record.status }, 201, 'Request submitted successfully.')
}

/** The stored record the caller created, or the HTTP 404 or 403 the backend would answer. */
function findOwned(records: MockApprovalRecord[], id: number, caller: MockCaller) {
  const record = records.find((r) => r.id === id)
  if (!record) return { invalid: failure(404, `Request ${id} was not found.`) }
  if (record.createdByUserId !== caller.userId) {
    return { invalid: failure(403, 'Only the creator can change this request.') }
  }
  return { record }
}

/** Puts the request back at Stage 1, keeping earlier history and adding an `Updated` entry. */
function restartApproval(
  record: MockApprovalRecord,
  stages: CreateRequestApiPayload['stages'],
  caller: MockCaller,
): void {
  record.status = 'Pending'
  record.currentStageOrder = 1
  record.completedAt = null
  record.concern = null
  record.cancellation = null
  record.stages = stages.map(toStageRecord)
  record.history.push({
    id: record.id * 10 + record.history.length + 1,
    stageOrder: 1,
    stageName: 'Update',
    performedByUserId: caller.userId,
    performedByName: caller.name,
    performedByEmail: caller.email,
    action: 'Updated',
    message: null,
    actionDate: new Date().toISOString(),
    performedByRoles: [{ id: 19, roleName: 'Normal User' }],
  })
}

export function updateRequest(
  id: number,
  payload: CreateRequestApiPayload,
  caller: MockCaller,
): MockResult {
  const records = loadRecords()
  const { record, invalid } = findOwned(records, id, caller)
  if (!record) return invalid
  const rejected = validateCreate(payload)
  if (rejected) return rejected
  const resolved = resolveLogistics(payload)
  if (resolved.invalid) return resolved.invalid

  for (const field of ['venue', 'startDate', 'endDate', 'startTime', 'endTime'] as const) {
    delete record[field]
  }
  Object.assign(record, resolved.logistics, {
    title: payload.title,
    description: payload.description,
    requestTypeId: payload.requestTypeId,
  })
  restartApproval(record, payload.stages, caller)
  saveRecords(records)
  return success(toDetailsDto(record, caller), 200, 'Request updated successfully.')
}

export function deleteRequest(id: number, caller: MockCaller): MockResult {
  const records = loadRecords()
  const { record, invalid } = findOwned(records, id, caller)
  if (!record) return invalid
  rememberIssuedIds()
  saveRecords(records.filter((r) => r !== record))
  return success({ id }, 200, 'Request deleted successfully.')
}
