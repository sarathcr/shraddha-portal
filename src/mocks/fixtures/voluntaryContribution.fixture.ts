import type {
  FundGroupCollectionDto,
  VoluntaryContributionDto,
} from '@/modules/finance/types/fundCollection.types'
import type { ActivityHistoryDto, FieldChangeDto } from '@/shared/types/history.types'
import { mockFundGroups } from './fundGroup.fixture'
import {
  MOCK_ACTIVE_COMMITTEE_ID,
  MOCK_INACTIVE_COMMITTEE_ID,
  buildFundGroupCollection,
  collectionStatus,
  mockMonthlyCollections,
  monthEnd,
  monthsInCommitteePeriod,
  findMockFinanceCommittee,
  findMonthRecord,
  getMockToday,
  resetMockMonthlyCollections,
  seedResolutionCases,
  seededFundGroups,
  setMockToday,
} from './fundCollection.fixture'
import { resetMockCollectionSettings } from './collectionSettings.fixture'
import { seedTransfers } from './treasurerTransfer.fixture'

export interface MockVoluntaryRecord {
  id: string
  committeeId: string
  name: string
  description: string
  createdOn: string
  fundGroups: FundGroupCollectionDto[]
}

export const mockVoluntaryContributions: MockVoluntaryRecord[] = []
/** History entries per voluntary contribution id, oldest first */
export const mockVoluntaryHistory: Record<string, ActivityHistoryDto[]> = {}

/** Collected total and status are derived from the member amounts */
export const toVoluntaryDto = (record: MockVoluntaryRecord): VoluntaryContributionDto => {
  const members = record.fundGroups.flatMap((group) => group.members)
  return {
    id: record.id,
    committeeId: record.committeeId,
    name: record.name,
    description: record.description,
    createdOn: record.createdOn,
    collectedAmount: record.fundGroups.reduce((sum, group) => sum + group.collectedAmount, 0),
    status: collectionStatus(members.filter((m) => m.status !== 'pending').length, members.length),
  }
}

export const hasRecordedAmounts = (record: { fundGroups: FundGroupCollectionDto[] }): boolean =>
  record.fundGroups.some((group) => group.paidCount > 0)

let historySequence = 0

export const appendVoluntaryHistory = (
  id: string,
  actionType: string,
  description: string,
  fieldChanges: FieldChangeDto[] = [],
  createdAt = new Date().toISOString(),
): void => {
  historySequence += 1
  ;(mockVoluntaryHistory[id] ??= []).push({
    id: `vh-${historySequence}`,
    module: 'Finance',
    feature: 'VoluntaryContribution',
    entityType: 'VoluntaryContribution',
    entityId: id,
    actionType,
    description,
    performedByUserId: 'user-1',
    performedByUserName: 'Arun Kumar',
    createdAt,
    actionSource: 'Manual',
    fieldChanges,
  })
}

/** A new contribution: every current fund group and member takes part, nothing collected yet */
export const newVoluntaryRecord = (
  committeeId: string,
  name: string,
  description: string,
): MockVoluntaryRecord => ({
  id: `vc-${Date.now()}`,
  committeeId,
  name,
  description,
  createdOn: new Date().toISOString(),
  fundGroups: mockFundGroups.map((group) =>
    buildFundGroupCollection(group, { due: null, paid: 0, paidOn: null, unpaid: Infinity }),
  ),
})

const seed = (
  id: string,
  committeeId: string,
  name: string,
  createdOn: string,
  amount: number,
  unpaid: number,
): MockVoluntaryRecord => {
  const record: MockVoluntaryRecord = {
    id,
    committeeId,
    name,
    description: `${name} drive for the committee year.`,
    createdOn,
    fundGroups: seededFundGroups().map((group, index) =>
      buildFundGroupCollection(group, {
        due: null,
        paid: amount,
        paidOn: createdOn.slice(0, 10),
        unpaid: unpaid === Infinity || index === 0 ? unpaid : 0,
      }),
    ),
  }
  if (id === 'vc-1') seedResolutionCases(record.fundGroups[0]!)
  appendVoluntaryHistory(
    id,
    'Created',
    `Created voluntary contribution ${name}`,
    [{ fieldName: 'Name', previousValue: null, currentValue: name }],
    createdOn,
  )
  if (unpaid !== Infinity)
    appendVoluntaryHistory(
      id,
      'Updated',
      'Recorded member amounts',
      [
        {
          fieldName: 'Collected',
          previousValue: 0,
          currentValue: toVoluntaryDto(record).collectedAmount,
        },
      ],
      `${createdOn.slice(0, 10)}T12:00:00Z`,
    )
  return record
}

/** Every status is covered; Book Drive has no amounts, so it can be deleted */
const seedVoluntary = (): MockVoluntaryRecord[] => [
  seed('vc-1', MOCK_ACTIVE_COMMITTEE_ID, 'Temple Renovation', '2026-09-12T10:00:00Z', 1000, 0),
  seed('vc-2', MOCK_ACTIVE_COMMITTEE_ID, 'Flood Relief', '2026-08-02T09:30:00Z', 750, 1),
  seed('vc-5', MOCK_ACTIVE_COMMITTEE_ID, 'Book Drive', '2026-06-20T08:15:00Z', 0, Infinity),
  seed('vc-3', MOCK_INACTIVE_COMMITTEE_ID, 'Diwali Celebration', '2025-10-20T08:00:00Z', 300, 0),
  seed('vc-4', MOCK_INACTIVE_COMMITTEE_ID, 'Medical Camp', '2025-06-15T11:00:00Z', 400, 1),
]

/** Restores every collection seed; pass `today` to fix the month bounding in tests */
export const resetMockFundCollections = (today: Date | null = null): void => {
  setMockToday(today)
  resetMockMonthlyCollections()
  Object.keys(mockVoluntaryHistory).forEach((id) => delete mockVoluntaryHistory[id])
  mockVoluntaryContributions.splice(0, mockVoluntaryContributions.length, ...seedVoluntary())
  resetMockCollectionSettings()
  // A completed month of the Active committee carries the seeded transfers
  const active = findMockFinanceCommittee(MOCK_ACTIVE_COMMITTEE_ID)!
  const month = monthsInCommitteePeriod(active, getMockToday())[3]
  seedTransfers(
    month ? findMonthRecord(MOCK_ACTIVE_COMMITTEE_ID, month)?.fundGroups : undefined,
    findVoluntaryRecord('vc-1')?.fundGroups,
    month ? monthEnd(month) : '',
  )
}

export const findVoluntaryRecord = (id: string): MockVoluntaryRecord | undefined =>
  mockVoluntaryContributions.find((item) => item.id === id)

/** True when a month or voluntary contribution recorded money or a mark for the group */
export const hasRecordedCollections = (fundGroupId: string): boolean =>
  [...mockMonthlyCollections, ...mockVoluntaryContributions].some((record) =>
    record.fundGroups.some((group) => group.fundGroupId === fundGroupId && group.paidCount > 0),
  )

resetMockFundCollections()
