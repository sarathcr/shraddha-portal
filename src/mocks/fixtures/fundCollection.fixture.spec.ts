import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { mockCommittees } from './committee.fixture'
import { mockFundGroups } from './fundGroup.fixture'
import {
  MOCK_ACTIVE_COMMITTEE_ID as ACTIVE,
  MOCK_INACTIVE_COMMITTEE_ID as INACTIVE,
  buildFundGroupCollection,
  collectionStatus,
  findMockFinanceCommittee,
  findMonthRecord,
  inactiveCommitteeError,
  mockFinanceCommittees,
  mockTodayIso,
  monthEnd,
  monthSummary,
  monthsInCommitteePeriod,
  refreshGroup,
} from './fundCollection.fixture'
import { resetMockFundCollections } from './voluntaryContribution.fixture'

const TODAY = new Date(2026, 10, 25) // 25 Nov 2026
const period = (startDate: string | null, endDate: string | null) => ({ startDate, endDate })

describe('monthsInCommitteePeriod', () => {
  it('stops at the current month of the current committee year', () => {
    expect(
      monthsInCommitteePeriod(period('2026-01-01', '2026-12-31'), new Date(2026, 2, 15)),
    ).toEqual(['2026-03', '2026-02', '2026-01'])
  })

  it('lists every month of a completed committee year, newest first', () => {
    const months = monthsInCommitteePeriod(period('2025-04-01', '2026-03-31'), TODAY)
    expect(months).toHaveLength(12)
    expect([months[0], months.at(-1)]).toEqual(['2026-03', '2025-04'])
  })

  it('lists nothing before the period starts or without a start date', () => {
    expect(monthsInCommitteePeriod(period('2027-04-01', '2028-03-31'), TODAY)).toEqual([])
    expect(monthsInCommitteePeriod(period(null, null), TODAY)).toEqual([])
  })

  it('crosses the year boundary and handles an open end date', () => {
    expect(
      monthsInCommitteePeriod(period('2026-11-01', '2027-10-31'), new Date(2027, 0, 5)),
    ).toEqual(['2027-01', '2026-12', '2026-11'])
    expect(monthsInCommitteePeriod(period('2026-10-01', null), TODAY)).toEqual([
      '2026-11',
      '2026-10',
    ])
  })

  it('computes month ends', () => {
    expect(monthEnd('2026-02')).toBe('2026-02-28')
    expect(monthEnd('2024-02')).toBe('2024-02-29')
  })
})

describe('status derivation', () => {
  it('derives collection status from paid counts', () => {
    expect(collectionStatus(0, 3)).toBe('not-collected')
    expect(collectionStatus(1, 3)).toBe('in-progress')
    expect(collectionStatus(3, 3)).toBe('completed')
  })

  it('derives member status, counts and totals; expected is null without dues', () => {
    const monthly = buildFundGroupCollection(mockFundGroups[0]!, {
      due: 500,
      paid: 450,
      paidOn: '2026-10-31',
      unpaid: 1,
    })
    expect(monthly).toMatchObject({
      paidCount: 2,
      memberCount: 3,
      collectedAmount: 900,
      expectedAmount: 1500,
      status: 'in-progress',
    })
    expect(monthly.members.map((m) => m.status)).toEqual(['pending', 'paid', 'paid'])
    monthly.members[0]!.paidAmount = 500
    expect(refreshGroup(monthly)).toMatchObject({ status: 'completed', collectedAmount: 1400 })
    const voluntary = buildFundGroupCollection(mockFundGroups[1]!, {
      due: null,
      paid: 0,
      paidOn: null,
      unpaid: Infinity,
    })
    expect(voluntary).toMatchObject({ expectedAmount: null, status: 'not-collected' })
  })
})

describe('monthly fixture', () => {
  beforeEach(() => resetMockFundCollections(TODAY))
  afterAll(() => resetMockFundCollections())

  it('has an Active committee containing today and an Inactive completed one', () => {
    const [active, inactive] = mockFinanceCommittees
    expect(active).toMatchObject({ id: ACTIVE, isActive: true })
    expect(inactive).toMatchObject({ id: INACTIVE, isActive: false })
    expect(active!.startDate! <= mockTodayIso() && active!.endDate! >= mockTodayIso()).toBe(true)
    expect(inactive!.endDate! < mockTodayIso()).toBe(true)
    mockFinanceCommittees.forEach((c) =>
      expect(mockCommittees.some((source) => source.id === c.id)).toBe(true),
    )
    expect(findMockFinanceCommittee('missing')).toBeUndefined()
  })

  it('generates every month automatically: not collected, in progress and completed', () => {
    expect(monthSummary(ACTIVE, '2026-11')).toMatchObject({
      month: '2026-11',
      expectedAmount: 3500,
      collectedAmount: 0,
      status: 'not-collected',
    })
    expect(monthSummary(ACTIVE, '2026-11').pendingGroups).toHaveLength(3)
    // A month without a record has nothing expected or collected
    expect(monthSummary(ACTIVE, '1999-01')).toEqual({
      month: '1999-01',
      expectedAmount: 0,
      collectedAmount: 0,
      pendingGroups: [],
      status: 'not-collected',
    })
    expect(monthSummary(ACTIVE, '2026-10')).toMatchObject({
      status: 'not-collected',
      collectedAmount: 0,
    })
    expect(monthSummary(ACTIVE, '2026-10').pendingGroups).toHaveLength(3)
    expect(monthSummary(ACTIVE, '2026-09')).toMatchObject({
      status: 'in-progress',
      expectedAmount: 2500,
      collectedAmount: 2000,
      pendingGroups: [{ id: 'fg-1', name: 'Annual Fund' }],
    })
    expect(monthSummary(ACTIVE, '2026-08')).toMatchObject({
      status: 'completed',
      pendingGroups: [],
    })
    expect(monthSummary(INACTIVE, '2026-02').status).toBe('in-progress')
    expect(monthSummary(INACTIVE, '2026-03').status).toBe('completed')
    expect(findMonthRecord(ACTIVE, '2026-11')?.fundGroups).toHaveLength(3)
  })

  it('builds the inactive error', () => {
    expect(inactiveCommitteeError('2025')).toEqual({
      message: 'Committee 2025 is inactive. Contributions cannot be changed.',
    })
  })
})
