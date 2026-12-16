import type {
  FundGroupCollectionDto,
  TreasurerTransferDto,
} from '@/modules/finance/types/fundCollection.types'
import { refreshGroup } from './fundCollection.fixture'

export const TRANSFER_FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
export const TRANSFER_MAX_BYTES = 5 * 1024 * 1024
export const MOCK_TRANSFERRED_BY = 'Arun Kumar'

// Small real files, so `View screenshot` opens something in the browser
const PNG_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
const PDF_TEXT =
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 300 144]/Parent 2 0 R>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'
const PDF_URL = `data:application/pdf;base64,${btoa(PDF_TEXT)}`

let transferSequence = 0
export const nextTransferId = (): string => {
  transferSequence += 1
  return `tt-${transferSequence}`
}

export const MOCK_APPROVED_BY = 'Finance Controller'

/** Records the group's latest transfer and recomputes its transfer state */
export const addTransfer = (
  group: FundGroupCollectionDto,
  transfer: Omit<
    TreasurerTransferDto,
    'id' | 'status' | 'approvalRequestId' | 'approvedByName' | 'approvedOn' | 'rejectionReason'
  > &
    Partial<TreasurerTransferDto>,
): TreasurerTransferDto => {
  const created: TreasurerTransferDto = {
    id: nextTransferId(),
    status: 'awaiting-approval',
    approvalRequestId: null,
    approvedByName: null,
    approvedOn: null,
    rejectionReason: null,
    ...transfer,
  }
  group.transfer = created
  refreshGroup(group)
  return created
}

/** The Treasurer's decision on a group's transfer */
export const settleTransfer = (
  group: FundGroupCollectionDto,
  decision: { approved: boolean; by: string; on: string; reason?: string | null },
): void => {
  if (!group.transfer) return
  Object.assign(group.transfer, {
    status: decision.approved ? 'approved' : 'rejected',
    approvedByName: decision.approved ? decision.by : null,
    approvedOn: decision.approved ? decision.on : null,
    rejectionReason: decision.approved ? null : (decision.reason ?? null),
  })
  refreshGroup(group)
}

const seedTransfer = (
  group: FundGroupCollectionDto | undefined,
  transferredOn: string,
  kind: 'png' | 'pdf',
): void => {
  if (!group) return
  addTransfer(group, {
    amount: group.collectedAmount,
    transferredOn,
    transferredByName: MOCK_TRANSFERRED_BY,
    screenshotName: kind === 'png' ? 'upi-receipt.png' : 'bank-statement.pdf',
    screenshotUrl: kind === 'png' ? PNG_URL : PDF_URL,
    // Seeded transfers were approved by the Treasurer the next hour
    status: 'approved',
    approvedByName: MOCK_APPROVED_BY,
    approvedOn: transferredOn.replace('T10:', 'T11:'),
  })
}

/** Waives a member with a comment, as Mark as Paid does */
export const markMember = (
  group: FundGroupCollectionDto | undefined,
  memberId: string,
  comment: string,
  markedPaidOn: string,
): void => {
  const member = group?.members.find((item) => item.memberId === memberId)
  if (!group || !member) return
  Object.assign(member, {
    paidAmount: null,
    paidOn: null,
    markedPaidComment: comment,
    markedPaidBy: MOCK_TRANSFERRED_BY,
    markedPaidOn,
  })
  refreshGroup(group)
}

const groupOf = (groups: FundGroupCollectionDto[] | undefined, id: string) =>
  groups?.find((group) => group.fundGroupId === id)

/**
 * In a completed month, Annual Fund is transferred (PNG) and Youth Wing is fully paid with one
 * member marked as paid, but not transferred; Temple Renovation's Annual Fund is transferred (PDF).
 */
export const seedTransfers = (
  monthGroups: FundGroupCollectionDto[] | undefined,
  voluntaryGroups: FundGroupCollectionDto[] | undefined,
  monthEndDate: string,
): void => {
  seedTransfer(groupOf(monthGroups, 'fg-1'), `${monthEndDate}T10:00:00Z`, 'png')
  markMember(
    groupOf(monthGroups, 'fg-3'),
    'u7',
    'Member on long-term medical leave; waived by committee.',
    `${monthEndDate}T09:00:00Z`,
  )
  seedTransfer(groupOf(voluntaryGroups, 'fg-1'), '2026-09-30T10:00:00Z', 'pdf')
}
