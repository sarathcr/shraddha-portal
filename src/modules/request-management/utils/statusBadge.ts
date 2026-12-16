import type { BadgeTone } from '@/shared/components'
import type { ActionType, RequestStatus, StageStatus } from '../types/request.types'

/** One place that decides how request, stage and history statuses look as badges. */

const LABELS: Record<string, string> = {
  ConcernRaised: 'Concern Raised',
  ConcernResolved: 'Concern Resolved',
  ApprovalRevoked: 'Approval Revoked',
  CancellationRequested: 'Cancellation Requested',
  CancellationApproved: 'Cancellation Approved',
  CancellationRejected: 'Cancellation Rejected',
}

/** Human-readable label for a request status, stage status or history action. */
export const statusLabel = (status: string): string => LABELS[status] ?? status

const REQUEST_TONES: Record<RequestStatus, BadgeTone> = {
  Pending: 'brand',
  Approved: 'success',
  ConcernRaised: 'warning',
  Cancelled: 'danger',
}

const STAGE_TONES: Record<StageStatus, BadgeTone> = {
  Upcoming: 'neutral',
  Active: 'brand',
  Completed: 'success',
  ConcernRaised: 'warning',
  Cancelled: 'danger',
}

const ACTION_TONES: Record<ActionType, BadgeTone> = {
  Submitted: 'brand',
  Approved: 'success',
  ConcernRaised: 'warning',
  ConcernResolved: 'brand',
  Cancelled: 'danger',
  ApprovalRevoked: 'danger',
  Updated: 'brand',
  CancellationRequested: 'warning',
  CancellationApproved: 'danger',
  CancellationRejected: 'brand',
}

export const requestStatusTone = (status: RequestStatus): BadgeTone =>
  REQUEST_TONES[status] ?? 'neutral'

export const stageStatusTone = (status: StageStatus): BadgeTone => STAGE_TONES[status] ?? 'neutral'

export const actionTone = (action: ActionType): BadgeTone => ACTION_TONES[action] ?? 'brand'
