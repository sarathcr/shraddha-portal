import type { AppCardModel, AppCardStatus } from '@/shared/components'
import { formatDate } from '@/shared/utils/dateUtils'
import type { RequestDto } from '../types/request.types'
import { richTextToPlain } from './richText'
import { requestStatusTone, statusLabel } from './statusBadge'

/** Shown on request and approval cards whose description is empty. */
export const EMPTY_REQUEST_DESCRIPTION = 'No description provided.'

const NO_VALUE = '—'

const cardDate = (value: string): string => {
  const formatted = formatDate(value)
  return formatted === 'N/A' ? NO_VALUE : formatted
}

const requestStatus = (request: RequestDto): AppCardStatus => ({
  label: statusLabel(request.status),
  tone: requestStatusTone(request.status),
})

/** Request List card: status badge, creator, created date and current approver. */
export const toRequestCard = (request: RequestDto): AppCardModel => ({
  title: request.title,
  description: richTextToPlain(request.descriptionHtml),
  emptyDescription: EMPTY_REQUEST_DESCRIPTION,
  avatar: { kind: 'request' },
  status: requestStatus(request),
  meta: [
    { key: 'createdBy', icon: 'pi pi-user', value: request.createdBy || NO_VALUE },
    { key: 'createdAt', icon: 'pi pi-calendar', value: cardDate(request.createdAt) },
    {
      key: 'currentApprover',
      label: 'Current Approver',
      value: request.currentApproverName || NO_VALUE,
      emphasis: true,
    },
  ],
})

/**
 * Approval badge: a raised concern wins, then the active stage, then the request status.
 */
const approvalStatus = (request: RequestDto): AppCardStatus => {
  if (request.status === 'ConcernRaised') return { label: 'Concern Raised', tone: 'warning' }
  const active = request.stages.find((stage) => stage.status === 'Active')
  if (active) return { label: `Stage ${active.sequence}: ${active.title}`, tone: 'brand' }
  return requestStatus(request)
}

/** Approval List card: stage badge, requester and submitted date. */
export const toApprovalCard = (request: RequestDto): AppCardModel => ({
  title: request.title,
  description: richTextToPlain(request.descriptionHtml),
  emptyDescription: EMPTY_REQUEST_DESCRIPTION,
  avatar: { kind: 'approval' },
  status: approvalStatus(request),
  meta: [
    { key: 'requestedBy', icon: 'pi pi-user', value: request.createdBy || NO_VALUE },
    {
      key: 'submittedAt',
      icon: 'pi pi-calendar',
      value: `Submitted ${cardDate(request.createdAt)}`,
    },
  ],
})
