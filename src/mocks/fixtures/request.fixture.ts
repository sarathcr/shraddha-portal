import type {
  ApprovalActionPayload,
  DefaultFlowDto,
  ListQueryBody,
} from '@/modules/request-management/types/request.api.types'
import type { ApproverUser } from '@/modules/request-management/types/request.types'
import {
  applyWorkflowAction,
  canViewRequest,
  isStageReached,
  MockRuleError,
  type MockCaller,
} from './requestRules'
import { notifyWorkflowAction } from './requestRuleShared'
import { toAssignedRow, toDetailsDto, toMyRequestRow } from './requestDtos'
import {
  failure,
  loadRecords,
  readStored,
  resetStoredRequests,
  saveRecords,
  storage,
  success,
  writeStored,
  type MockResult,
} from './requestMockStore'
import {
  initialRequests,
  mockApproverUsers,
  mockRequester,
  type MockApprovalRecord,
} from './requestSeedData'

export { mockApproverUsers, mockRequester, initialRequests }
export { MOCK_TREASURER_USER_ID } from './requestSeedData'
export { toDetailsDto } from './requestDtos'
export { createRequest, deleteRequest, updateRequest } from './requestMutations'
export type { MockCaller } from './requestRules'
export type { MockResult } from './requestMockStore'

const CALLER_KEY = 'shraddha_mock_approval_caller'

let simulatedApprover: MockCaller | null = null

export function resetMockRequests(): void {
  resetStoredRequests()
  simulatedApprover = null
  try {
    storage()?.removeItem(CALLER_KEY)
  } catch {
    // Storage is optional in mock mode
  }
}

const toCaller = (user: ApproverUser | MockCaller): MockCaller => ({
  userId: user.userId,
  name: user.name,
  email: user.email,
  hasApproveReject: 'hasApproveReject' in user ? user.hasApproveReject : true,
})

/** The approver chosen in the mock-only role switcher. */
export function getSimulatedApprover(): MockCaller {
  simulatedApprover ??= readStored<MockCaller>(CALLER_KEY) ?? toCaller(mockApproverUsers[0]!)
  return simulatedApprover
}

export function setSimulatedCaller(user: ApproverUser | MockCaller): void {
  simulatedApprover = toCaller(user)
  writeStored(CALLER_KEY, simulatedApprover)
}

const requesterCaller = (): MockCaller => ({ ...mockRequester, hasApproveReject: false })

/**
 * There is no real identity in mock mode, so the screen stands in for the signed-in user:
 * Request screens act as the requester, and Approval screens as the switcher's approver.
 */
export function resolveMockCaller(): MockCaller {
  const path = typeof window !== 'undefined' ? window.location.pathname : ''
  return /\/requests(\/|$)/i.test(path) ? requesterCaller() : getSimulatedApprover()
}

function matchesFilters(record: MockApprovalRecord, filterMap: Record<string, string> = {}) {
  const { search, status, requestedBy } = filterMap
  if (status && status !== 'All' && record.status !== status) return false
  if (requestedBy && record.createdByName !== requestedBy) return false
  if (!search?.trim()) return true
  const term = search.trim().toLowerCase()
  return [record.title, record.description, record.createdByName].some((value) =>
    value.toLowerCase().includes(term),
  )
}

function paged<T>(items: T[], body: ListQueryBody): MockResult {
  const { pageNumber = 1, pageSize = 10 } = body?.pagination ?? {}
  const start = (pageNumber - 1) * pageSize
  return {
    status: 200,
    data: {
      succeeded: true,
      message: null,
      errors: null,
      data: items.slice(start, start + pageSize),
      pageNumber,
      pageSize,
      totalRecords: items.length,
      totalPages: Math.ceil(items.length / pageSize),
    },
  }
}

const newestFirst = (records: MockApprovalRecord[]): MockApprovalRecord[] =>
  [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export function getMyRequestsPage(body: ListQueryBody, caller: MockCaller): MockResult {
  const rows = newestFirst(loadRecords())
    // Fund Transfer requests are the Treasurer's only, so never in the coordinator's list
    .filter(
      (r) =>
        r.createdByUserId === caller.userId &&
        !r.fundTransfer &&
        matchesFilters(r, body?.filterMap),
    )
    .map((r) => toMyRequestRow(r, caller))
  return paged(rows, body)
}

const isRecipient = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  record.concern?.recipientUserId === caller.userId

/** Answered from the creator's own request list, so not listed among their approvals. */
const isOwnConcern = (record: MockApprovalRecord, caller: MockCaller): boolean =>
  !!record.concern?.targetIsRequester && record.createdByUserId === caller.userId

export function getAssignedPage(body: ListQueryBody, caller: MockCaller): MockResult {
  const rows = newestFirst(loadRecords())
    .filter(
      (r) =>
        !isOwnConcern(r, caller) &&
        (isRecipient(r, caller) ||
          r.stages.some((s) => s.approverUserId === caller.userId && isStageReached(r, s))) &&
        matchesFilters(r, body?.filterMap),
    )
    .map((r) => toAssignedRow(r, caller))
  return paged(rows, body)
}

export function getPendingPage(body: ListQueryBody, caller: MockCaller): MockResult {
  const rows = newestFirst(loadRecords())
    .filter((r) => {
      if (r.cancellation?.status === 'Pending') return false
      const waiting =
        r.status === 'Pending'
          ? r.stages[r.currentStageOrder - 1]?.approverUserId === caller.userId
          : r.status === 'ConcernRaised' && isRecipient(r, caller)
      return waiting && matchesFilters(r, body?.filterMap)
    })
    .map((r) => toAssignedRow(r, caller))
  return paged(rows, body)
}

export function getRequestDetails(id: number, caller: MockCaller): MockResult {
  const record = loadRecords().find((r) => r.id === id)
  if (!record) return failure(404, `Request ${id} was not found.`)
  // A Fund Transfer request does not exist for anyone but the Treasurer
  if (record.fundTransfer && !canViewRequest(record, caller)) {
    return failure(404, `Request ${id} was not found.`)
  }
  if (!canViewRequest(record, caller)) {
    return failure(403, 'You do not have access to this request.')
  }
  return success(toDetailsDto(record, caller))
}

export function submitWorkflowAction(
  id: number,
  payload: ApprovalActionPayload,
  caller: MockCaller,
): MockResult {
  const records = loadRecords()
  const record = records.find((r) => r.id === id)
  if (!record) return failure(404, `Request ${id} was not found.`)
  try {
    applyWorkflowAction(record, caller, payload)
  } catch (err) {
    if (err instanceof MockRuleError) return failure(err.status, err.message)
    throw err
  }
  saveRecords(records)
  notifyWorkflowAction(record, caller)
  return success(toDetailsDto(record, caller))
}

export function getDefaultFlow(): MockResult {
  const president = mockApproverUsers[0]!
  const data: DefaultFlowDto = {
    president: {
      userId: president.userId,
      name: president.name,
      email: president.email,
      role: 'Committee President',
    },
    defaultStages: [
      { stageOrder: 1, stageName: 'Committee President', userId: president.userId, isFixed: true },
    ],
  }
  return success(data)
}

export function searchEligibleApprovers(search?: string): MockResult {
  const term = search?.trim().toLowerCase()
  const matches = term
    ? mockApproverUsers.filter((u) =>
        [u.email, u.name, u.department].some((value) => value.toLowerCase().includes(term)),
      )
    : mockApproverUsers
  return success(matches.map((u) => ({ ...u, roles: [{ id: u.userId, roleName: u.department }] })))
}

export function getApprovedEventRequests(): MockResult {
  const approved = newestFirst(loadRecords()).filter(
    (record) =>
      record.status === 'Approved' && Boolean(record.venue || record.startDate || record.endDate),
  )
  return success(
    approved.map((record) => ({
      id: record.id,
      title: record.title,
      venue: record.venue ?? '',
      startDate: record.startDate ?? null,
      endDate: record.endDate ?? null,
      startTime: record.startTime ?? '',
      endTime: record.endTime ?? '',
    })),
  )
}
