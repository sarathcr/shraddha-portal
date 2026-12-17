/** Finance › Fund Collection: monthly and voluntary contributions per committee year */

export interface FundCollectionCommitteeDto {
  id: string
  year: string
  /** ISO 8601 date */
  startDate: string | null
  endDate: string | null
  isActive: boolean
}

export type CollectionStatus = 'not-collected' | 'in-progress' | 'completed'
/** Months are generated automatically, so a month always has a collection status */
export type MonthStatus = CollectionStatus
export type MemberContributionStatus = 'paid' | 'marked-paid' | 'marked-not-paid' | 'pending'
/** `awaiting-approval` until the Treasurer approves the transfer request */
export type TransferStatus = 'not-transferred' | 'awaiting-approval' | 'transferred'
/** The Treasurer's decision on a transfer */
export type TransferApprovalStatus = 'awaiting-approval' | 'approved' | 'rejected'

/** A fund group named in a listing, e.g. a month's pending groups */
export interface FundGroupRef {
  id: string
  name: string
}

export interface MonthlyContributionSummaryDto {
  /** YYYY-MM */
  month: string
  /** INR; null when the API has not populated the month yet */
  expectedAmount: number | null
  collectedAmount: number | null
  /** Fund groups with a `Pending` member; null when the API has not populated the month yet */
  pendingGroups: FundGroupRef[] | null
  status: MonthStatus
}

export interface MemberContributionDto {
  memberId: string
  memberName: string
  /** Monthly: the remaining balance (0 once resolved); null for voluntary */
  dueAmount: number | null
  /** Null when nothing is recorded */
  paidAmount: number | null
  /** ISO date */
  paidOn: string | null
  /** `paid` when `paidAmount` is set (including 0); `marked-paid` when waived and `marked-not-paid` when declined, both with a comment */
  status: MemberContributionStatus
  /** Set when `marked-paid` or `marked-not-paid` */
  markedPaidComment: string | null
  markedPaidBy: string | null
  /** ISO 8601 */
  markedPaidOn: string | null
}

/** Comment for Mark as Paid and Mark as Not Paid */
export interface MarkMemberPayload {
  committeeId: string
  /** Required, trimmed, max 500 */
  comment: string
}

/** @deprecated alias kept for existing imports; use `MarkMemberPayload` */
export type MarkPaidPayload = MarkMemberPayload

export interface FundGroupCollectionDto {
  fundGroupId: string
  fundGroupName: string
  coordinatorName: string
  /** Null for voluntary */
  expectedAmount: number | null
  collectedAmount: number
  /** Paid, marked-paid and marked-not-paid: every resolved member */
  paidCount: number
  memberCount: number
  transferStatus: TransferStatus
  /** Every member paid, marked-paid or marked-not-paid, something collected, and no transfer awaiting or approved */
  canTransfer: boolean
  /** `completed` when every member is resolved */
  status: CollectionStatus
  members: MemberContributionDto[]
  /** The latest transfer: awaiting approval, approved, or rejected (then it can be submitted again) */
  transfer: TreasurerTransferDto | null
}

/** Collected money handed to the treasurer, with its proof of transfer */
export interface TreasurerTransferDto {
  id: string
  amount: number
  /** ISO 8601 */
  transferredOn: string
  transferredByName: string
  screenshotName: string
  /** Opens in a new tab */
  screenshotUrl: string
  status: TransferApprovalStatus
  /** The Fund Transfer approval request on the Treasurer's Approvals page */
  approvalRequestId: number | null
  /** Whether the viewer can open that request (only the Treasurer can); absent means no */
  canViewRequest?: boolean
  approvedByName: string | null
  /** ISO 8601 */
  approvedOn: string | null
  /** The Treasurer's reason, when rejected */
  rejectionReason: string | null
}

/** `multipart/form-data` fields of a transfer */
export interface TreasurerTransferForm {
  committeeId: string
  /** Must equal the group's `collectedAmount` */
  amount: number
  /** Required; PNG, JPG/JPEG, WEBP or PDF; at most 5 MB */
  screenshot: File
}

/** Collected totals of one committee year, for the landing summary cards */
export interface CommitteeCollectionSummaryDto {
  committeeId: string
  /** Over the bounded month list */
  monthlyCollected: number
  monthsCompleted: number
  monthsListed: number
  voluntaryCollected: number
  voluntaryCount: number
  /** `monthlyCollected + voluntaryCollected` */
  totalCollected: number
  /** Approved treasurer transfers for the committee */
  totalTransferred: number
}

export interface CollectionSettingsDto {
  committeeId: string
  /** Null when not configured */
  monthlyAmountPerMember: number | null
  /** True only when the committee starts after today */
  editable: boolean
  updatedOn: string | null
  updatedByName: string | null
}

export interface CollectionSettingsPayload {
  committeeId: string
  /** Greater than 0, at most 2 decimals */
  monthlyAmountPerMember: number
}

export interface MonthlyContributionDetailDto extends MonthlyContributionSummaryDto {
  committee: FundCollectionCommitteeDto
  /** Every fund group of the month; empty when there are none */
  fundGroups: FundGroupCollectionDto[]
}

export interface MemberAmountPayload {
  committeeId: string
  /** 0 or more, at most 2 decimals */
  amount: number
  /** ISO date, not in the future */
  paidOn: string
}

export interface VoluntaryContributionPayload {
  committeeId: string
  /** Required, trimmed, max 100, unique within the committee */
  name: string
  /** Optional, max 500 */
  description: string
}

export interface VoluntaryContributionDto {
  id: string
  committeeId: string
  name: string
  description: string
  /** ISO 8601 */
  createdOn: string
  collectedAmount: number
  status: CollectionStatus
}

export interface VoluntaryContributionDetailDto extends VoluntaryContributionDto {
  committee: FundCollectionCommitteeDto
  fundGroups: FundGroupCollectionDto[]
}

/** Which collection a member amount belongs to: a month (`YYYY-MM`) or a voluntary contribution */
export type CollectionKind = 'monthly' | 'voluntary'

export type FundCollectionTab = 'monthly' | 'voluntary'
