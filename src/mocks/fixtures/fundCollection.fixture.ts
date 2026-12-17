import type {
  CollectionStatus,
  MemberContributionStatus,
  FundCollectionCommitteeDto,
  FundGroupCollectionDto,
  MemberContributionDto,
  MonthlyContributionSummaryDto,
} from '@/modules/finance/types/fundCollection.types'
import type { ApiErrorDto, FundGroupDto } from '@/modules/finance/types/fundGroup.types'
import { mockCommittees } from './committee.fixture'
import { findMockUser, mockFundGroups } from './fundGroup.fixture'

/** Ids shared with the `/committee/pagination` fixture so the selector and collections agree */
export const MOCK_ACTIVE_COMMITTEE_ID = 'committee-2026'
export const MOCK_INACTIVE_COMMITTEE_ID = 'committee-2025'
export const MOCK_AMOUNT_PER_MEMBER = 500

export const findMockFinanceCommittee = (id: string): FundCollectionCommitteeDto | undefined => {
  const committee = mockCommittees.find((item) => item.id === id)
  if (!committee) return undefined
  return {
    id: committee.id,
    year: committee.year,
    startDate: committee.startDate ?? null,
    endDate: committee.endDate ?? null,
    isActive: committee.isActive,
  }
}

/** One Active committee whose period contains today, and one Inactive, completed committee */
export const mockFinanceCommittees: FundCollectionCommitteeDto[] = [
  MOCK_ACTIVE_COMMITTEE_ID,
  MOCK_INACTIVE_COMMITTEE_ID,
].map((id) => findMockFinanceCommittee(id)!)

export const TRANSFERRED_MESSAGE =
  'A transfer for this group is already awaiting approval or has been approved by the treasurer.'

export const inactiveCommitteeError = (year: string): ApiErrorDto => ({
  message: `Committee ${year} is inactive. Contributions cannot be changed.`,
})

// ── "Today" is injectable so the month bounding and paid dates are testable ────
let mockToday: Date | null = null
export const getMockToday = (): Date => mockToday ?? new Date()
export const setMockToday = (today: Date | null): void => {
  mockToday = today
}

const monthKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

/** `YYYY-MM-DD` of the mock today, in local time */
export const mockTodayIso = (): string => {
  const today = getMockToday()
  return `${monthKey(today)}-${String(today.getDate()).padStart(2, '0')}`
}

const previousMonth = (month: string): string => {
  const [year, value] = month.split('-').map(Number) as [number, number]
  return value === 1 ? `${year - 1}-12` : `${year}-${String(value - 1).padStart(2, '0')}`
}

/** Last day of a `YYYY-MM` month as an ISO date */
export const monthEnd = (month: string): string => {
  const [year, value] = month.split('-').map(Number) as [number, number]
  const lastDay = new Date(Date.UTC(year, value, 0)).getUTCDate()
  return `${month}-${String(lastDay).padStart(2, '0')}`
}

/**
 * The months of a committee period up to the current month, newest first. A completed period
 * lists every month; a period that has not started lists none.
 */
export const monthsInCommitteePeriod = (
  committee: Pick<FundCollectionCommitteeDto, 'startDate' | 'endDate'>,
  today: Date,
): string[] => {
  if (!committee.startDate) return []
  const first = committee.startDate.slice(0, 7)
  const end = committee.endDate?.slice(0, 7) ?? monthKey(today)
  const current = monthKey(today)
  const months: string[] = []
  for (let month = end < current ? end : current; month >= first; month = previousMonth(month))
    months.push(month)
  return months
}

// ── Status and totals are derived, as the API does ─────────────────────────────
export const collectionStatus = (paid: number, total: number): CollectionStatus =>
  paid === 0 ? 'not-collected' : paid === total ? 'completed' : 'in-progress'

/**
 * Paid when an amount is recorded (even 0), else the mark (paid or not paid, kept from the
 * member's current status) when a comment is set, else pending
 */
const memberStatus = (member: MemberContributionDto): MemberContributionStatus => {
  if (member.paidAmount !== null) return 'paid'
  if (!member.markedPaidComment) return 'pending'
  return member.status === 'marked-not-paid' ? 'marked-not-paid' : 'marked-paid'
}

/** The amount a monthly member owes before any payment; `dueAmount` is the remaining balance */
const baseDue = new WeakMap<MemberContributionDto, number | null>()
const remainingDue = (member: MemberContributionDto): number | null => {
  if (!baseDue.has(member)) baseDue.set(member, member.dueAmount)
  const base = baseDue.get(member) ?? null
  if (base === null) return null
  if (member.status === 'marked-paid' || member.status === 'marked-not-paid') return 0
  return Math.max(base - (member.paidAmount ?? 0), 0)
}

const TRANSFER_STATE = {
  'awaiting-approval': 'awaiting-approval',
  approved: 'transferred',
  rejected: 'not-transferred',
} as const

/** A transfer awaiting or approved blocks another; a rejected one can be submitted again */
export const hasOpenTransfer = (group: FundGroupCollectionDto): boolean =>
  Boolean(group.transfer && group.transfer.status !== 'rejected')

/** Recomputes member statuses, counts, totals, transfer state and the group status */
export const refreshGroup = (group: FundGroupCollectionDto): FundGroupCollectionDto => {
  group.members.forEach((member) => {
    member.status = memberStatus(member)
    member.dueAmount = remainingDue(member)
  })
  const settled = group.members.filter((member) => member.status !== 'pending')
  const dues = group.members.map((member) => baseDue.get(member) ?? member.dueAmount)
  const collected = group.members.reduce((sum, member) => sum + (member.paidAmount ?? 0), 0)
  const fullyPaid = settled.length === group.members.length
  return Object.assign(group, {
    paidCount: settled.length,
    memberCount: group.members.length,
    collectedAmount: collected,
    expectedAmount: dues.some((due) => due === null)
      ? null
      : (dues as number[]).reduce((sum, due) => sum + due, 0),
    transferStatus: group.transfer ? TRANSFER_STATE[group.transfer.status] : 'not-transferred',
    canTransfer: !hasOpenTransfer(group) && fullyPaid && collected > 0,
    status: collectionStatus(settled.length, group.members.length),
  })
}

/**
 * Seeds the not-paid, partial-payment and zero-amount cases on a group's members after the
 * first: Not Paid, then a part payment of 300 (monthly, so Due shows the balance) or a `0` amount (voluntary)
 */
export const seedResolutionCases = (group: FundGroupCollectionDto): void => {
  const [, notPaid, third] = group.members
  if (notPaid)
    Object.assign(notPaid, {
      status: 'marked-not-paid',
      paidAmount: null,
      paidOn: null,
      markedPaidComment: 'Member opted out for this month.',
      markedPaidBy: 'Arun Kumar',
      markedPaidOn: '2026-10-28T09:00:00Z',
    })
  if (third) third.paidAmount = third.dueAmount === null ? 0 : 300
  refreshGroup(group)
}

export interface CollectionSeed {
  /** Due amount per member; null for voluntary */
  due: number | null
  /** Amount recorded for paying members */
  paid: number
  paidOn: string | null
  /** How many members, from the first, have not paid */
  unpaid: number
}

export const buildFundGroupCollection = (
  group: FundGroupDto,
  seed: CollectionSeed,
): FundGroupCollectionDto =>
  refreshGroup({
    fundGroupId: group.id,
    fundGroupName: group.name,
    coordinatorName: findMockUser(group.coordinatorId)?.name ?? '',
    expectedAmount: null,
    collectedAmount: 0,
    paidCount: 0,
    memberCount: 0,
    transferStatus: 'not-transferred',
    canTransfer: false,
    status: 'not-collected',
    transfer: null,
    members: group.selectedUsers.map(
      (userId, index): MemberContributionDto => ({
        memberId: userId,
        memberName: findMockUser(userId)?.name ?? userId,
        dueAmount: seed.due,
        paidAmount: index < seed.unpaid ? null : seed.paid,
        paidOn: index < seed.unpaid ? null : seed.paidOn,
        status: 'pending',
        markedPaidComment: null,
        markedPaidBy: null,
        markedPaidOn: null,
      }),
    ),
  })

// ── Monthly contributions ──────────────────────────────────────────────────────
export interface MockMonthRecord {
  committeeId: string
  month: string
  fundGroups: FundGroupCollectionDto[]
}

export const mockMonthlyCollections: MockMonthRecord[] = []

// Emergency Relief (fg-2) has no recorded collections, so it can be deleted
export const seededFundGroups = (): FundGroupDto[] =>
  mockFundGroups.filter((group) => group.id === 'fg-1' || group.id === 'fg-3')

const generatedMonth = (
  committeeId: string,
  month: string,
  unpaid: number,
  groups: FundGroupDto[] = seededFundGroups(),
): MockMonthRecord => ({
  committeeId,
  month,
  fundGroups: groups.map((group, index) =>
    buildFundGroupCollection(group, {
      due: MOCK_AMOUNT_PER_MEMBER,
      paid: MOCK_AMOUNT_PER_MEMBER,
      paidOn: monthEnd(month),
      unpaid: unpaid === Infinity || index === 0 ? unpaid : 0,
    }),
  ),
})

/**
 * Months are generated automatically. Active: the current and previous months not collected
 * with every group (3 pending groups), the one before in progress (1 pending group), older
 * ones completed (none pending). Inactive: the second newest in progress, the rest completed.
 */
const seedMonths = (today: Date): MockMonthRecord[] =>
  mockFinanceCommittees.flatMap((committee) =>
    monthsInCommitteePeriod(committee, today).flatMap((month, index) => {
      if (committee.isActive && index <= 1)
        return [generatedMonth(committee.id, month, Infinity, mockFundGroups)]
      const unpaid = committee.isActive ? (index === 2 ? 1 : 0) : index === 1 ? 1 : 0
      const record = generatedMonth(committee.id, month, unpaid)
      if (committee.isActive && index === 4) seedResolutionCases(record.fundGroups[0]!)
      return [record]
    }),
  )

export const resetMockMonthlyCollections = (): void => {
  mockMonthlyCollections.splice(0, mockMonthlyCollections.length, ...seedMonths(getMockToday()))
}

export const findMonthRecord = (committeeId: string, month: string): MockMonthRecord | undefined =>
  mockMonthlyCollections.find((item) => item.committeeId === committeeId && item.month === month)

/** Monthly summary; a month without fund groups has nothing expected or collected */
export const monthSummary = (committeeId: string, month: string): MonthlyContributionSummaryDto => {
  const groups = findMonthRecord(committeeId, month)?.fundGroups ?? []
  const members = groups.flatMap((group) => group.members)
  return {
    month,
    expectedAmount: groups.reduce((sum, group) => sum + (group.expectedAmount ?? 0), 0),
    collectedAmount: groups.reduce((sum, group) => sum + group.collectedAmount, 0),
    pendingGroups: groups
      .filter((group) => group.members.some((member) => member.status === 'pending'))
      .map((group) => ({ id: group.fundGroupId, name: group.fundGroupName })),
    status: collectionStatus(members.filter((m) => m.status !== 'pending').length, members.length),
  }
}
resetMockMonthlyCollections()
