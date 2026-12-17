import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import {
  MOCK_ACTIVE_COMMITTEE_ID as ACTIVE,
  MOCK_INACTIVE_COMMITTEE_ID as INACTIVE,
} from './fundCollection.fixture'
import {
  appendVoluntaryHistory,
  findVoluntaryRecord,
  hasRecordedAmounts,
  hasRecordedCollections,
  mockVoluntaryContributions,
  mockVoluntaryHistory,
  newVoluntaryRecord,
  resetMockFundCollections,
  toVoluntaryDto,
} from './voluntaryContribution.fixture'

describe('voluntary contribution fixture', () => {
  beforeEach(() => resetMockFundCollections(new Date(2026, 10, 25)))
  afterAll(() => resetMockFundCollections())

  it('seeds at least 2 contributions per committee covering every status', () => {
    for (const id of [ACTIVE, INACTIVE])
      expect(
        mockVoluntaryContributions.filter((v) => v.committeeId === id).length,
      ).toBeGreaterThanOrEqual(2)
    const statuses = mockVoluntaryContributions.map((v) => toVoluntaryDto(v).status)
    expect(new Set(statuses)).toEqual(new Set(['completed', 'in-progress', 'not-collected']))
  })

  it('derives the DTO, with one deletable contribution without amounts', () => {
    expect(toVoluntaryDto(findVoluntaryRecord('vc-1')!)).toMatchObject({
      name: 'Temple Renovation',
      collectedAmount: 3000,
      status: 'completed',
    })
    expect(toVoluntaryDto(findVoluntaryRecord('vc-2')!)).toMatchObject({ status: 'in-progress' })
    const bookDrive = findVoluntaryRecord('vc-5')!
    expect(toVoluntaryDto(bookDrive)).toMatchObject({ status: 'not-collected', collectedAmount: 0 })
    expect(hasRecordedAmounts(bookDrive)).toBe(false)
    expect(hasRecordedAmounts(findVoluntaryRecord('vc-1')!)).toBe(true)
    expect(findVoluntaryRecord('missing')).toBeUndefined()
  })

  it('keeps history entries for every contribution', () => {
    mockVoluntaryContributions.forEach((v) =>
      expect(mockVoluntaryHistory[v.id]?.[0]).toMatchObject({
        actionType: 'Created',
        entityType: 'VoluntaryContribution',
        entityId: v.id,
      }),
    )
    appendVoluntaryHistory('vc-new', 'Updated', 'Changed')
    expect(mockVoluntaryHistory['vc-new']).toHaveLength(1)
  })

  it('creates new contributions with every fund group and member, nothing collected', () => {
    const record = newVoluntaryRecord(ACTIVE, 'Medical Aid', '')
    expect(record.fundGroups).toHaveLength(3)
    expect(record.fundGroups.every((g) => g.paidCount === 0 && g.expectedAmount === null)).toBe(
      true,
    )
  })

  it('knows which fund groups have recorded collections', () => {
    expect(hasRecordedCollections('fg-1')).toBe(true)
    expect(hasRecordedCollections('fg-2')).toBe(false)
  })
})
