import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyWorkflowAction,
  canViewRequest,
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
const MANAGER = caller(14)
const FINANCE = caller(15)
const REQUESTER: MockCaller = { ...mockRequester, hasApproveReject: false }
const MESSAGE = '<p>Reason</p>'

const seed = (id: number): MockApprovalRecord =>
  JSON.parse(JSON.stringify(initialRequests.find((r) => r.id === id))) as MockApprovalRecord

function expectRejected(run: () => void, status: number): void {
  let thrown: unknown
  try {
    run()
  } catch (err) {
    thrown = err
  }
  expect(thrown).toBeInstanceOf(MockRuleError)
  expect((thrown as MockRuleError).status).toBe(status)
}

describe('mock approval rule engine', () => {
  let record: MockApprovalRecord

  beforeEach(() => {
    record = seed(102) // Pending at Stage 2 (HR) of 3
  })

  describe('Approve', () => {
    it('advances an intermediate stage and keeps the request Pending', () => {
      applyWorkflowAction(record, HR, { action: 'Approve', message: 'ok' }, 'now')
      expect(record.stages[1]).toMatchObject({
        status: 'Approved',
        actionDate: 'now',
        actionMessage: 'ok',
      })
      expect(record.currentStageOrder).toBe(3)
      expect(record.status).toBe('Pending')
      expect(record.history.at(-1)).toMatchObject({ action: 'Approved', performedByUserId: 13 })
    })

    it('completes the request at the final stage', () => {
      record = seed(103)
      applyWorkflowAction(record, MANAGER, { action: 'Approve' }, 'now')
      expect(record.status).toBe('Approved')
      expect(record.completedAt).toBe('now')
    })

    it('rejects anyone but the active approver with 403', () => {
      expectRejected(() => applyWorkflowAction(record, FINANCE, { action: 'Approve' }), 403)
      expect(record).toEqual(seed(102))
    })

    it('rejects the active approver without ApproveReject with 403', () => {
      expectRejected(
        () => applyWorkflowAction(record, caller(13, false), { action: 'Approve' }),
        403,
      )
    })

    it('rejects approving while a concern is open with 422', () => {
      record = seed(104)
      expectRejected(() => applyWorkflowAction(record, PRESIDENT, { action: 'Approve' }), 422)
      expect(record).toEqual(seed(104))
    })
  })

  describe('Cancel', () => {
    it('raises a cancellation request without cancelling', () => {
      applyWorkflowAction(record, HR, { action: 'Cancel', message: MESSAGE }, 'now')
      expect(record.status).toBe('Pending')
      expect(record.completedAt).toBeNull()
      expect(record.cancellation).toMatchObject({ status: 'Pending', reason: MESSAGE })
    })

    it.each(['', '   ', '<p> </p>', '<p>&nbsp;</p>', undefined])(
      'rejects the empty reason %j with 422',
      (message) => {
        expectRejected(() => applyWorkflowAction(record, HR, { action: 'Cancel', message }), 422)
      },
    )

    it('lets a stage concern recipient request cancellation, keeping the concern', () => {
      record = seed(104)
      applyWorkflowAction(record, PRESIDENT, { action: 'Cancel', message: MESSAGE })
      expect(record.status).toBe('ConcernRaised')
      expect(record.cancellation).toMatchObject({ status: 'Pending', stageOrder: 1 })
    })

    it('rejects a requester recipient with 403', () => {
      record = seed(101)
      applyWorkflowAction(record, PRESIDENT, { action: 'RaiseConcern', message: MESSAGE })
      expectRejected(
        () => applyWorkflowAction(record, REQUESTER, { action: 'Cancel', message: MESSAGE }),
        403,
      )
    })

    it('rejects cancelling a concluded request with 422', () => {
      record = seed(106)
      expectRejected(
        () => applyWorkflowAction(record, HR, { action: 'Cancel', message: MESSAGE }),
        422,
      )
    })
  })

  describe('RaiseConcern', () => {
    it('defaults to the previous stage', () => {
      applyWorkflowAction(record, HR, { action: 'RaiseConcern', message: MESSAGE })
      expect(record.status).toBe('ConcernRaised')
      expect(record.stages[1]!.status).toBe('ConcernRaised')
      expect(record.currentStageOrder).toBe(1)
      expect(record.concern).toEqual({
        recipientUserId: 12,
        targetIsRequester: false,
        raisedByStageOrder: 2,
      })
    })

    it('routes to a selected upcoming stage', () => {
      applyWorkflowAction(record, HR, {
        action: 'RaiseConcern',
        message: MESSAGE,
        targetStageOrder: 3,
      })
      expect(record.currentStageOrder).toBe(3)
      expect(record.concern?.recipientUserId).toBe(14)
    })

    it.each([{}, { targetRequester: true }])(
      'routes Stage 1 to the requester with %j',
      (target) => {
        record = seed(101)
        applyWorkflowAction(record, PRESIDENT, {
          action: 'RaiseConcern',
          message: MESSAGE,
          ...target,
        })
        expect(record.status).toBe('ConcernRaised')
        expect(record.currentStageOrder).toBe(1)
        expect(record.concern).toMatchObject({
          recipientUserId: mockRequester.userId,
          targetIsRequester: true,
        })
      },
    )

    it.each([
      ['its own stage', { targetStageOrder: 2 }],
      ['a missing stage', { targetStageOrder: 9 }],
      ['both a stage and the requester', { targetStageOrder: 1, targetRequester: true }],
    ])('rejects targeting %s with 422 and changes nothing', (_name, target) => {
      expectRejected(
        () =>
          applyWorkflowAction(record, HR, { action: 'RaiseConcern', message: MESSAGE, ...target }),
        422,
      )
      expect(record).toEqual(seed(102))
    })

    it('rejects an empty message with 422 and a non-approver with 403', () => {
      expectRejected(() => applyWorkflowAction(record, HR, { action: 'RaiseConcern' }), 422)
      expectRejected(
        () => applyWorkflowAction(record, FINANCE, { action: 'RaiseConcern', message: MESSAGE }),
        403,
      )
    })
  })

  describe('ResolveConcern', () => {
    it('resumes at the raising stage and leaves the earlier approval intact', () => {
      record = seed(104)
      applyWorkflowAction(record, PRESIDENT, { action: 'ResolveConcern', message: MESSAGE })
      expect(record.status).toBe('Pending')
      expect(record.currentStageOrder).toBe(2)
      expect(record.stages[1]!.status).toBe('Pending')
      expect(record.stages[0]!.status).toBe('Approved')
      expect(record.concern).toBeNull()
      expect(record.history.at(-1)).toMatchObject({ action: 'ConcernResolved', message: MESSAGE })
    })

    it('lets a requester without ApproveReject resolve their concern', () => {
      record = seed(101)
      applyWorkflowAction(record, PRESIDENT, { action: 'RaiseConcern', message: MESSAGE })
      applyWorkflowAction(record, REQUESTER, { action: 'ResolveConcern', message: MESSAGE })
      expect(record.status).toBe('Pending')
      expect(record.currentStageOrder).toBe(1)
    })

    it('returns an upcoming recipient to upcoming, and they lose access', () => {
      applyWorkflowAction(record, HR, {
        action: 'RaiseConcern',
        message: MESSAGE,
        targetStageOrder: 3,
      })
      expect(canViewRequest(record, MANAGER)).toBe(true)
      applyWorkflowAction(record, MANAGER, { action: 'ResolveConcern', message: MESSAGE })
      expect(record.currentStageOrder).toBe(2)
      expect(record.stages[2]!.status).toBe('Pending')
      expect(canViewRequest(record, MANAGER)).toBe(false)
    })

    it('rejects a non-recipient with 403, and empty or no open concern with 422', () => {
      const concern = seed(104)
      expectRejected(
        () => applyWorkflowAction(concern, HR, { action: 'ResolveConcern', message: MESSAGE }),
        403,
      )
      expectRejected(
        () => applyWorkflowAction(concern, PRESIDENT, { action: 'ResolveConcern' }),
        422,
      )
      expectRejected(
        () => applyWorkflowAction(record, HR, { action: 'ResolveConcern', message: MESSAGE }),
        422,
      )
    })
  })

  describe('RevokeApproval', () => {
    it('returns an approved request to Pending at the final stage', () => {
      record = seed(105)
      applyWorkflowAction(record, FINANCE, { action: 'RevokeApproval', message: MESSAGE })
      expect(record.status).toBe('Pending')
      expect(record.completedAt).toBeNull()
      expect(record.stages[2]!.status).toBe('Pending')
      expect(record.currentStageOrder).toBe(3)
      expect(record.history.at(-1)).toMatchObject({ action: 'ApprovalRevoked', message: MESSAGE })
    })

    it('rejects other callers with 403, and empty or non-Approved with 422', () => {
      const approved = seed(105)
      expectRejected(
        () => applyWorkflowAction(approved, HR, { action: 'RevokeApproval', message: MESSAGE }),
        403,
      )
      expectRejected(
        () => applyWorkflowAction(approved, FINANCE, { action: 'RevokeApproval' }),
        422,
      )
      expectRejected(
        () => applyWorkflowAction(seed(106), HR, { action: 'RevokeApproval', message: MESSAGE }),
        422,
      )
    })
  })

  it('rejects an unknown action with 422', () => {
    expectRejected(
      () => applyWorkflowAction(record, HR, { action: 'Nope' as unknown as 'Approve' }),
      422,
    )
  })

  describe('availableActions', () => {
    it('gives the current approver decision actions', () => {
      expect(getAvailableActions(record, HR)).toEqual(['Approve', 'Cancel', 'RaiseConcern'])
    })

    it('gives an approver without permission nothing', () => {
      expect(getAvailableActions(record, caller(13, false))).toEqual([])
    })

    it('gives a stage recipient resolution actions, and others nothing', () => {
      const concern = seed(104)
      expect(getAvailableActions(concern, PRESIDENT)).toEqual(['ResolveConcern', 'Cancel'])
      expect(getAvailableActions(concern, HR)).toEqual([])
      expect(getAvailableActions(concern, REQUESTER)).toEqual([])
    })

    it('gives a requester recipient only ResolveConcern', () => {
      record = seed(101)
      applyWorkflowAction(record, PRESIDENT, { action: 'RaiseConcern', message: MESSAGE })
      expect(getAvailableActions(record, REQUESTER)).toEqual(['ResolveConcern'])
    })

    it('gives only the final approver RevokeApproval on an approved request', () => {
      const approved = seed(105)
      expect(getAvailableActions(approved, FINANCE)).toEqual(['RevokeApproval'])
      expect(getAvailableActions(approved, HR)).toEqual([])
    })

    it('agrees with the action rules for every seeded state and caller', () => {
      const actions = [
        'Approve',
        'Cancel',
        'RaiseConcern',
        'ResolveConcern',
        'RevokeApproval',
        'ApproveCancellation',
        'RejectCancellation',
      ] as const
      const callers = [PRESIDENT, HR, MANAGER, FINANCE, REQUESTER, caller(99)]
      initialRequests.forEach(({ id }) => {
        callers.forEach((who) => {
          const allowed = getAvailableActions(seed(id), who)
          actions.forEach((action) => {
            let succeeded = true
            try {
              applyWorkflowAction(seed(id), who, {
                action,
                message: MESSAGE,
                targetRequester: true,
              })
            } catch {
              succeeded = false
            }
            expect(`${id}/${who.userId}/${action}: ${succeeded}`).toBe(
              `${id}/${who.userId}/${action}: ${allowed.includes(action)}`,
            )
          })
        })
      })
    })
  })

  describe('details access', () => {
    it('allows the creator and reached approvers, and blocks upcoming or unrelated users', () => {
      const atStage1 = seed(101)
      expect(canViewRequest(atStage1, REQUESTER)).toBe(true)
      expect(canViewRequest(atStage1, PRESIDENT)).toBe(true)
      expect(canViewRequest(atStage1, FINANCE)).toBe(false)
      expect(canViewRequest(atStage1, caller(99))).toBe(false)
    })
  })
})
