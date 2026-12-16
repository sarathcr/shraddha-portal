import { beforeEach, describe, expect, it } from 'vitest'
import type { WorkflowAction } from '@/modules/request-management/types/request.api.types'
import {
  applyWorkflowAction,
  getAvailableActions,
  MockRuleError,
  type MockCaller,
} from './requestRules'
import { initialRequests, mockRequester, type MockApprovalRecord } from './requestSeedData'

const caller = (userId: number, hasApproveReject = true): MockCaller => ({
  userId,
  name: `User ${userId}`,
  email: `${userId}@shraddha.org`,
  hasApproveReject,
})

const PRESIDENT = caller(12)
const HR = caller(13)
const REQUESTER: MockCaller = { ...mockRequester, hasApproveReject: false }
const MESSAGE = '<p>Sponsor withdrew</p>'
const REVIEW = ['ApproveCancellation', 'RejectCancellation'] as const
const PAUSED = ['Approve', 'Cancel', 'RaiseConcern', 'ResolveConcern', 'RevokeApproval'] as const

const seed = (id: number): MockApprovalRecord =>
  JSON.parse(JSON.stringify(initialRequests.find((r) => r.id === id))) as MockApprovalRecord

const statusOf = (run: () => void): number | undefined => {
  try {
    run()
  } catch (err) {
    return (err as MockRuleError).status
  }
}

describe('mock cancellation rules', () => {
  let record: MockApprovalRecord

  const act = (who: MockCaller, action: WorkflowAction, message = MESSAGE, now = 'now') =>
    applyWorkflowAction(record, who, { action, message }, now)

  beforeEach(() => {
    record = seed(102) // Pending at Stage 2 (HR) of 3
  })

  describe('raising a cancellation', () => {
    it('creates a pending request for the creator and changes nothing else', () => {
      act(HR, 'Cancel')
      expect(record.cancellation).toEqual({
        id: 1,
        status: 'Pending',
        stageOrder: 2,
        stageName: 'HR Approval',
        requestedByUserId: 13,
        requestedByName: HR.name,
        requestedByEmail: HR.email,
        reason: MESSAGE,
        requestedAt: 'now',
        reviewerUserId: mockRequester.userId,
        reviewerName: mockRequester.name,
        reviewerEmail: mockRequester.email,
        reviewComment: null,
        reviewedAt: null,
      })
      const before = seed(102)
      expect(record).toMatchObject({ status: 'Pending', currentStageOrder: 2, completedAt: null })
      expect(record.stages).toEqual(before.stages)
      expect(record.history.at(-1)).toMatchObject({
        action: 'CancellationRequested',
        message: MESSAGE,
      })
    })

    it.each(['', '   ', '<p> </p>'])('rejects the reason %j with 422', (reason) => {
      expect(statusOf(() => act(HR, 'Cancel', reason))).toBe(422)
      expect(record).toEqual(seed(102))
    })

    it('keeps an open concern when its stage recipient cancels', () => {
      record = seed(104)
      act(PRESIDENT, 'Cancel')
      expect(record.cancellation).toMatchObject({ status: 'Pending', stageOrder: 1 })
      expect(record.status).toBe('ConcernRaised')
      expect(record.concern).toEqual(seed(104).concern)
    })

    it('numbers a second cancellation after the first', () => {
      act(HR, 'Cancel')
      act(REQUESTER, 'RejectCancellation')
      act(HR, 'Cancel')
      expect(record.cancellation).toMatchObject({ id: 2, status: 'Pending', reviewComment: null })
    })
  })

  describe('while pending', () => {
    beforeEach(() => {
      act(HR, 'Cancel')
    })

    it.each(PAUSED)('rejects %s with 422 and changes nothing', (action) => {
      const before = structuredClone(record)
      expect(statusOf(() => act(HR, action))).toBe(422)
      expect(statusOf(() => act(REQUESTER, action))).toBe(422)
      expect(record).toEqual(before)
    })

    it('gives only the creator the review actions, without ApproveReject', () => {
      expect(getAvailableActions(record, REQUESTER)).toEqual([...REVIEW])
      expect(getAvailableActions(record, HR)).toEqual([])
      expect(getAvailableActions(record, PRESIDENT)).toEqual([])
    })

    it.each(REVIEW)('rejects %s from anyone but the creator with 403', (action) => {
      const before = structuredClone(record)
      expect(statusOf(() => act(HR, action))).toBe(403)
      expect(record).toEqual(before)
    })

    it.each(REVIEW)('rejects %s without a comment with 422', (action) => {
      const before = structuredClone(record)
      expect(statusOf(() => act(REQUESTER, action, '<p> </p>'))).toBe(422)
      expect(record).toEqual(before)
    })

    it('cancels the request when the creator approves', () => {
      act(REQUESTER, 'ApproveCancellation', '<p>Agreed</p>', 'later')
      expect(record.cancellation).toMatchObject({
        status: 'Approved',
        reviewComment: '<p>Agreed</p>',
        reviewedAt: 'later',
      })
      expect(record).toMatchObject({ status: 'Cancelled', completedAt: 'later', concern: null })
      expect(record.stages[1]).toMatchObject({ status: 'Cancelled', actionMessage: MESSAGE })
      expect(record.history.at(-1)).toMatchObject({
        action: 'CancellationApproved',
        message: '<p>Agreed</p>',
      })
      for (const who of [REQUESTER, HR, PRESIDENT]) {
        expect(getAvailableActions(record, who)).toEqual([])
      }
    })

    it('resumes where it paused when the creator rejects', () => {
      act(REQUESTER, 'RejectCancellation', '<p>Still needed</p>', 'later')
      expect(record.cancellation).toMatchObject({
        status: 'Rejected',
        reviewComment: '<p>Still needed</p>',
        reviewedAt: 'later',
      })
      expect(record).toMatchObject({ status: 'Pending', currentStageOrder: 2, completedAt: null })
      expect(record.stages).toEqual(seed(102).stages)
      expect(record.history.at(-1)).toMatchObject({ action: 'CancellationRejected' })
      expect(getAvailableActions(record, HR)).toEqual(['Approve', 'Cancel', 'RaiseConcern'])
    })
  })

  it('restores an open concern on rejection, so the recipient can resolve or cancel', () => {
    record = seed(104)
    act(PRESIDENT, 'Cancel')
    act(REQUESTER, 'RejectCancellation')
    expect(record.status).toBe('ConcernRaised')
    expect(record.concern).toEqual(seed(104).concern)
    expect(getAvailableActions(record, PRESIDENT)).toEqual(['ResolveConcern', 'Cancel'])
  })

  it('closes an open concern on approval', () => {
    record = seed(104)
    act(PRESIDENT, 'Cancel')
    act(REQUESTER, 'ApproveCancellation')
    expect(record).toMatchObject({ status: 'Cancelled', concern: null, currentStageOrder: 1 })
    expect(record.stages[0]!.status).toBe('Cancelled')
  })

  it.each(REVIEW)('rejects %s with 422 when nothing is pending', (action) => {
    expect(statusOf(() => act(REQUESTER, action))).toBe(422)
    expect(record).toEqual(seed(102))
  })
})
