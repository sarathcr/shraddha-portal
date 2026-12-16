import { formatMonth } from '@/modules/finance/utils/collectionDisplay'
import type {
  FundGroupCollectionDto,
  TreasurerTransferDto,
} from '@/modules/finance/types/fundCollection.types'
import { loadRecords, nextRequestId, saveRecords } from './fixtures/requestMockStore'
import { onWorkflowAction, setFundTransferDescriber } from './fixtures/requestRuleShared'
import type { FundTransferDetailsDto } from '@/modules/request-management/types/request.api.types'
import {
  MOCK_TREASURER_USER_ID,
  mockApproverUsers,
  type MockApprovalRecord,
} from './fixtures/requestSeedData'
import { getSimulatedApprover } from './fixtures/request.fixture'
import { mockMonthlyCollections } from './fixtures/fundCollection.fixture'
import {
  findVoluntaryRecord,
  mockVoluntaryContributions,
} from './fixtures/voluntaryContribution.fixture'
import { MOCK_TRANSFERRED_BY, settleTransfer } from './fixtures/treasurerTransfer.fixture'

/**
 * A transfer to the treasurer raises a Fund Transfer approval request, assigned to the
 * committee's Treasurer as its only stage. Approving or rejecting it settles the transfer.
 */

/** Not a request type users can pick; Fund Transfer requests are only raised by Fund Collection */
export const FUND_TRANSFER_REQUEST_TYPE_ID = 100

/** The mock committee's Treasurer: the Finance Controller approver */
export const mockTreasurer = mockApproverUsers.find((u) => u.userId === MOCK_TREASURER_USER_ID)!

/** The coordinator who submits transfers in mock mode */
export const mockTransferRequester = {
  userId: 201,
  name: MOCK_TRANSFERRED_BY,
  email: 'arun@shraddha.org',
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

/** `November 2026` for a month, the contribution's name for a voluntary one */
export const collectionLabel = (kind: string, key: string): string =>
  kind === 'monthly' ? formatMonth(key) : (findVoluntaryRecord(key)?.name ?? key)

const describe = (group: FundGroupCollectionDto, transfer: TreasurerTransferDto, label: string) =>
  [
    `<p>Transfer of <strong>₹${transfer.amount.toFixed(2)}</strong> collected by `,
    `<strong>${escapeHtml(group.fundGroupName)}</strong> for ${escapeHtml(label)}.</p>`,
    `<p>Submitted by ${escapeHtml(transfer.transferredByName)}. `,
    `<a href="${escapeHtml(transfer.screenshotUrl)}" target="_blank" rel="noopener">`,
    `View screenshot (${escapeHtml(transfer.screenshotName)})</a></p>`,
  ].join('')

/** The only stage: the committee's Treasurer */
const treasurerStage = (): MockApprovalRecord['stages'][number] => ({
  stageOrder: 1,
  stageName: 'Treasurer',
  approverUserId: mockTreasurer.userId,
  approverName: mockTreasurer.name,
  approverEmail: mockTreasurer.email,
  status: 'Pending',
  actionDate: null,
  actionMessage: null,
})

const submittedEntry = (id: number, now: string): MockApprovalRecord['history'][number] => ({
  id: id * 10 + 1,
  stageOrder: 1,
  stageName: 'Submission',
  performedByUserId: mockTransferRequester.userId,
  performedByName: mockTransferRequester.name,
  performedByEmail: mockTransferRequester.email,
  action: 'Submitted',
  message: null,
  actionDate: now,
  performedByRoles: [{ id: 19, roleName: 'Normal User' }],
})

/** Stores the Fund Transfer request and returns its id */
export interface TransferCollection {
  kind: 'monthly' | 'voluntary'
  /** `November 2026`, or the voluntary contribution's name */
  label: string
  committeeYear: string
}

export const createFundTransferRequest = (
  group: FundGroupCollectionDto,
  transfer: TreasurerTransferDto,
  collection: TransferCollection,
): number => {
  const label = collection.label
  const records = loadRecords()
  const id = nextRequestId()
  const now = transfer.transferredOn
  const requester = mockTransferRequester
  const record: MockApprovalRecord = {
    id,
    title: `Fund Transfer – ${group.fundGroupName} – ${label}`,
    description: describe(group, transfer, label),
    requestTypeId: FUND_TRANSFER_REQUEST_TYPE_ID,
    status: 'Pending',
    currentStageOrder: 1,
    createdByUserId: requester.userId,
    createdByName: requester.name,
    createdByEmail: requester.email,
    createdAt: now,
    completedAt: null,
    concern: null,
    fundTransfer: {
      transferId: transfer.id,
      collectionKind: collection.kind,
      collectionLabel: collection.label,
      committeeYear: collection.committeeYear,
    },
    stages: [treasurerStage()],
    history: [submittedEntry(id, now)],
  }
  records.unshift(record)
  saveRecords(records)
  return id
}

const findTransferGroup = (transferId: string): FundGroupCollectionDto | undefined =>
  [...mockMonthlyCollections, ...mockVoluntaryContributions]
    .flatMap((collection) => collection.fundGroups)
    .find((group) => group.transfer?.id === transferId)

/** Approve → Transferred; Cancel (reject) → Not transferred with the reason */
export const settleFromRequest = (record: MockApprovalRecord): void => {
  if (!record.fundTransfer) return
  if (record.status !== 'Approved' && record.status !== 'Cancelled') return
  const group = findTransferGroup(record.fundTransfer.transferId)
  if (!group || group.transfer?.status !== 'awaiting-approval') return
  const stage = record.stages[0]!
  settleTransfer(group, {
    approved: record.status === 'Approved',
    by: stage.approverName,
    on: stage.actionDate ?? new Date().toISOString(),
    reason: stage.actionMessage,
  })
}

onWorkflowAction(settleFromRequest)

/** The approval page's view of the transfer, read live from its fund group */
export const describeTransferRequest = (
  record: MockApprovalRecord,
): FundTransferDetailsDto | null => {
  const link = record.fundTransfer
  const group = link && findTransferGroup(link.transferId)
  const transfer = group?.transfer
  if (!link || !group || !transfer) return null
  return {
    fundGroupName: group.fundGroupName,
    coordinatorName: group.coordinatorName,
    collectionKind: link.collectionKind ?? 'monthly',
    collectionLabel: link.collectionLabel ?? '',
    committeeYear: link.committeeYear ?? '',
    amount: transfer.amount,
    paidCount: group.paidCount,
    memberCount: group.memberCount,
    transferredByName: transfer.transferredByName,
    transferredOn: transfer.transferredOn,
    screenshotName: transfer.screenshotName,
    screenshotUrl: transfer.screenshotUrl,
    transferStatus: group.transferStatus,
  }
}

setFundTransferDescriber(describeTransferRequest)

/** Only the Treasurer can open a Fund Transfer request; the mock's signed-in user is the switcher's */
export const isMockTreasurer = (): boolean => getSimulatedApprover().userId === mockTreasurer.userId

/** Response copies of the groups, each transfer telling whether the viewer can open its request */
export const withRequestAccess = (groups: FundGroupCollectionDto[]): FundGroupCollectionDto[] => {
  const canViewRequest = isMockTreasurer()
  return groups.map((group) =>
    group.transfer ? { ...group, transfer: { ...group.transfer, canViewRequest } } : group,
  )
}
