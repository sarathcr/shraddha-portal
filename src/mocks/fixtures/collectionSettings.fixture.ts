import type { CollectionSettingsDto } from '@/modules/finance/types/fundCollection.types'
import {
  MOCK_ACTIVE_COMMITTEE_ID,
  MOCK_INACTIVE_COMMITTEE_ID,
  findMockFinanceCommittee,
  mockTodayIso,
} from './fundCollection.fixture'

type StoredSettings = Omit<CollectionSettingsDto, 'editable'>

/** Monthly collection amount per committee; committees without an entry are not configured */
export const mockCollectionSettings: Record<string, StoredSettings> = {}

/** Only an upcoming committee (starting after the mock today) can have its amount set */
export const isUpcomingCommittee = (committeeId: string): boolean => {
  const startDate = findMockFinanceCommittee(committeeId)?.startDate
  return Boolean(startDate && startDate.slice(0, 10) > mockTodayIso())
}

export const collectionSettingsFor = (committeeId: string): CollectionSettingsDto => ({
  ...(mockCollectionSettings[committeeId] ?? {
    committeeId,
    monthlyAmountPerMember: null,
    updatedOn: null,
    updatedByName: null,
  }),
  editable: isUpcomingCommittee(committeeId),
})

const seed = (committeeId: string, amount: number, updatedOn: string): StoredSettings => ({
  committeeId,
  monthlyAmountPerMember: amount,
  updatedOn,
  updatedByName: 'Arun Kumar',
})

/** Active and Inactive are configured at 500; the upcoming 2027 committee has no amount yet */
export const resetMockCollectionSettings = (): void => {
  Object.keys(mockCollectionSettings).forEach((id) => delete mockCollectionSettings[id])
  mockCollectionSettings[MOCK_ACTIVE_COMMITTEE_ID] = seed(
    MOCK_ACTIVE_COMMITTEE_ID,
    500,
    '2026-04-01T09:00:00Z',
  )
  mockCollectionSettings[MOCK_INACTIVE_COMMITTEE_ID] = seed(
    MOCK_INACTIVE_COMMITTEE_ID,
    500,
    '2025-04-01T09:00:00Z',
  )
}
resetMockCollectionSettings()
