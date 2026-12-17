import type { BadgeTone } from '@/shared/components/AppBadge.vue'
import type {
  MemberContributionStatus,
  MonthStatus,
  TransferStatus,
} from '../types/fundCollection.types'

const INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** `₹2,500`, `₹450.5` */
export const formatCurrency = (amount: number): string => INR.format(amount)

const INR_EXACT = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Always 2 decimals, for confirmations and transfers: `₹1,000.00` */
export const formatRupees = (amount: number): string => INR_EXACT.format(amount)

/** Like `formatCurrency`, with `—` when there is no amount (e.g. a month not generated) */
export const formatAmount = (amount: number | null | undefined): string =>
  amount === null || amount === undefined ? '—' : formatCurrency(amount)

/** `Annual Fund +2`, `Annual Fund`, `None`, or `—` before generate */
export const formatPendingGroups = (groups: { name: string }[] | null): string => {
  if (groups === null) return '—'
  if (!groups.length) return 'None'
  return groups.length === 1 ? groups[0]!.name : `${groups[0]!.name} +${groups.length - 1}`
}

/** `2026-03` → `March 2026` */
export const formatMonth = (month: string): string => {
  const [year, value] = month.split('-').map(Number)
  if (!year || !value) return month
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, value - 1, 1)))
}

export interface StatusBadge {
  label: string
  tone: BadgeTone
}

const COLLECTION_STATUS: Record<MonthStatus, StatusBadge> = {
  'not-collected': { label: 'Not collected', tone: 'danger' },
  'in-progress': { label: 'In progress', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
}

const MEMBER_STATUS: Record<MemberContributionStatus, StatusBadge> = {
  paid: { label: 'Paid', tone: 'success' },
  // AppBadge has no info tone; brand is the closest
  'marked-paid': { label: 'Marked as paid', tone: 'brand' },
  'marked-not-paid': { label: 'Not Paid', tone: 'danger' },
  pending: { label: 'Pending', tone: 'warning' },
}

const UNKNOWN_STATUS: StatusBadge = { label: 'Unknown', tone: 'neutral' }

/** A status the UI does not know (e.g. from an older API) falls back to a neutral badge */
export const collectionStatusBadge = (status: MonthStatus): StatusBadge =>
  COLLECTION_STATUS[status] ?? UNKNOWN_STATUS

export const memberStatusBadge = (status: MemberContributionStatus): StatusBadge =>
  MEMBER_STATUS[status] ?? UNKNOWN_STATUS

const TRANSFER_STATUS: Record<TransferStatus, StatusBadge> = {
  'not-transferred': { label: 'Not transferred', tone: 'neutral' },
  'awaiting-approval': { label: 'Awaiting Approval', tone: 'warning' },
  transferred: { label: 'Transferred', tone: 'success' },
}

export const transferStatusBadge = (status: TransferStatus): StatusBadge => TRANSFER_STATUS[status]
