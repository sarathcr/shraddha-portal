import { describe, it, expect } from 'vitest'
import { actionTone, requestStatusTone, stageStatusTone, statusLabel } from './statusBadge'

describe('statusBadge', () => {
  it('labels multi-word statuses and passes others through', () => {
    expect(statusLabel('ConcernRaised')).toBe('Concern Raised')
    expect(statusLabel('ConcernResolved')).toBe('Concern Resolved')
    expect(statusLabel('ApprovalRevoked')).toBe('Approval Revoked')
    expect(statusLabel('Approved')).toBe('Approved')
    expect(statusLabel('CancellationRequested')).toBe('Cancellation Requested')
    expect(statusLabel('CancellationApproved')).toBe('Cancellation Approved')
    expect(statusLabel('CancellationRejected')).toBe('Cancellation Rejected')
  })

  it.each([
    ['Pending', 'brand'],
    ['Approved', 'success'],
    ['ConcernRaised', 'warning'],
    ['Cancelled', 'danger'],
  ] as const)('gives request status %s the %s tone', (status, tone) => {
    expect(requestStatusTone(status)).toBe(tone)
  })

  it.each([
    ['Upcoming', 'neutral'],
    ['Active', 'brand'],
    ['Completed', 'success'],
    ['ConcernRaised', 'warning'],
    ['Cancelled', 'danger'],
  ] as const)('gives stage status %s the %s tone', (status, tone) => {
    expect(stageStatusTone(status)).toBe(tone)
  })

  it.each([
    ['Submitted', 'brand'],
    ['Approved', 'success'],
    ['ConcernRaised', 'warning'],
    ['ConcernResolved', 'brand'],
    ['Cancelled', 'danger'],
    ['ApprovalRevoked', 'danger'],
    ['CancellationRequested', 'warning'],
    ['CancellationApproved', 'danger'],
    ['CancellationRejected', 'brand'],
  ] as const)('gives history action %s the %s tone', (action, tone) => {
    expect(actionTone(action)).toBe(tone)
  })

  it('falls back to a neutral tone for unknown values', () => {
    expect(requestStatusTone('Unknown' as never)).toBe('neutral')
    expect(stageStatusTone('Unknown' as never)).toBe('neutral')
  })
})
