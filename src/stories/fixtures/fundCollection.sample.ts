import type {
  FundGroupCollectionDto,
  MemberContributionDto,
  TreasurerTransferDto,
} from '@/modules/finance/types/fundCollection.types'

const member = (
  memberId: string,
  memberName: string,
  paidAmount: number | null,
  paidOn: string | null,
  dueAmount: number | null = 500,
): MemberContributionDto => ({
  memberId,
  memberName,
  dueAmount,
  paidAmount,
  paidOn,
  status: paidAmount === null ? 'pending' : 'paid',
  markedPaidComment: null,
  markedPaidBy: null,
  markedPaidOn: null,
})

const marked = (memberId: string, memberName: string, comment: string): MemberContributionDto => ({
  ...member(memberId, memberName, null, null),
  status: 'marked-paid',
  markedPaidComment: comment,
  markedPaidBy: 'Arun Kumar',
  markedPaidOn: '2026-10-28T09:00:00Z',
})

const markedNotPaid = (
  memberId: string,
  memberName: string,
  comment: string,
): MemberContributionDto => ({
  ...member(memberId, memberName, null, null, 0),
  status: 'marked-not-paid',
  markedPaidComment: comment,
  markedPaidBy: 'Arun Kumar',
  markedPaidOn: '2026-10-28T09:00:00Z',
})

export const transferSample: TreasurerTransferDto = {
  id: 't-1',
  amount: 1000,
  transferredOn: '2026-10-31T10:00:00Z',
  transferredByName: 'Arun Kumar',
  screenshotName: 'upi-receipt.png',
  screenshotUrl: 'https://example.org/transfers/upi-receipt.png',
  status: 'approved',
  approvalRequestId: 301,
  approvedByName: 'Finance Controller',
  approvedOn: '2026-10-31T11:00:00Z',
  rejectionReason: null,
}

/**
 * Monthly fund group collections: one not fully paid, one fully paid with a marked member and
 * ready to transfer, one transferred
 */
export const fundGroupCollectionsSample: FundGroupCollectionDto[] = [
  {
    fundGroupId: 'fg-1',
    fundGroupName: 'Annual Fund',
    coordinatorName: 'Asha Nair',
    expectedAmount: 1500,
    collectedAmount: 950,
    paidCount: 2,
    memberCount: 3,
    transferStatus: 'not-transferred',
    canTransfer: false,
    status: 'in-progress',
    transfer: null,
    members: [
      member('u1', 'Aarav Mehta', null, null),
      member('u3', 'Rohit Patel', 500, '2026-10-31'),
      member('u4', 'Asha Nair', 450, '2026-10-30'),
    ],
  },
  {
    fundGroupId: 'fg-2',
    fundGroupName: 'Emergency Relief',
    coordinatorName: 'Nisha Sharma',
    expectedAmount: 1000,
    collectedAmount: 500,
    paidCount: 3,
    memberCount: 3,
    transferStatus: 'not-transferred',
    canTransfer: true,
    status: 'completed',
    transfer: null,
    members: [
      member('u2', 'Nisha Sharma', 500, '2026-10-29'),
      marked('u5', 'Ravi Kumar', 'Member on long-term medical leave; waived by committee.'),
      markedNotPaid('u8', 'Dev Anand', 'Member opted out for this month.'),
    ],
  },
  {
    fundGroupId: 'fg-3',
    fundGroupName: 'Youth Wing',
    coordinatorName: 'Meera Iyer',
    expectedAmount: 1000,
    collectedAmount: 1000,
    paidCount: 2,
    memberCount: 2,
    transferStatus: 'transferred',
    canTransfer: false,
    status: 'completed',
    transfer: transferSample,
    members: [
      member('u6', 'Meera Iyer', 500, '2026-10-30'),
      member('u7', 'Kiran Das', 500, '2026-10-29'),
    ],
  },
]

/** A voluntary collection: no due or expected amounts */
export const voluntaryGroupCollectionsSample: FundGroupCollectionDto[] = [
  {
    fundGroupId: 'fg-1',
    fundGroupName: 'Annual Fund',
    coordinatorName: 'Asha Nair',
    expectedAmount: null,
    collectedAmount: 1000,
    paidCount: 1,
    memberCount: 2,
    transferStatus: 'not-transferred',
    canTransfer: false,
    status: 'in-progress',
    transfer: null,
    members: [
      member('u1', 'Aarav Mehta', 1000, '2026-08-02', null),
      member('u3', 'Rohit Patel', null, null, null),
    ],
  },
]
