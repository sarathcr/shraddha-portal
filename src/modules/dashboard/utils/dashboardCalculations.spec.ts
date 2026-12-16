import { describe, it, expect } from 'vitest'
import {
  deriveEventStatus,
  formatInr,
  formatMonthLabel,
  formatPercent,
  percentChange,
  sumMonths,
  sumSeries,
} from './dashboardCalculations'

const NOW = new Date(2026, 5, 15, 12)
const event = (status: string, startDate: string, endDate: string) =>
  ({ status, startDate, endDate }) as Parameters<typeof deriveEventStatus>[0]

describe('percentChange / formatPercent', () => {
  it('shows an increase', () => {
    expect(formatPercent(percentChange(124000, 114300))).toBe('+8.5%')
  })
  it('shows a decrease', () => {
    expect(formatPercent(percentChange(90, 100))).toBe('-10%')
  })
  it('has no percentage when the previous value is 0', () => {
    expect(percentChange(10, 0)).toBeNull()
    expect(formatPercent(null)).toBe('')
  })
})

describe('sums', () => {
  it('sums series and month keys', () => {
    expect(sumSeries([1, 2, 3])).toBe(6)
    expect(
      sumMonths(
        [
          { month: '2026-01', contributions: 5, sponsorships: 1, eventExpenses: 0 },
          { month: '2026-02', contributions: 7, sponsorships: 1, eventExpenses: 0 },
        ],
        'contributions',
      ),
    ).toBe(12)
  })
})

describe('formatInr', () => {
  it.each([
    [124000, '₹ 1.24 L'],
    [150000, '₹ 1.5 L'],
    [25000000, '₹ 2.5 Cr'],
    [12500, '₹ 12,500'],
    [-250000, '-₹ 2.5 L'],
  ])('formats %d', (amount, expected) => expect(formatInr(amount)).toBe(expected))
})

describe('deriveEventStatus', () => {
  it('Scheduled and running today is Ongoing', () => {
    expect(deriveEventStatus(event('Scheduled', '2026-06-15', '2026-06-15'), NOW)).toBe('Ongoing')
    expect(deriveEventStatus(event('Scheduled', '2026-06-10', '2026-06-20'), NOW)).toBe('Ongoing')
  })
  it('Scheduled and ended is Completed', () => {
    expect(deriveEventStatus(event('Scheduled', '2026-06-01', '2026-06-14'), NOW)).toBe('Completed')
  })
  it('Scheduled in the future is Upcoming', () => {
    expect(deriveEventStatus(event('Scheduled', '2026-06-16', '2026-06-20'), NOW)).toBe('Upcoming')
  })
  it.each(['Cancelled', 'Postponed', 'Pending'])('keeps %s whatever the dates', (status) => {
    expect(deriveEventStatus(event(status, '2026-06-10', '2026-06-20'), NOW)).toBe(status)
  })
})

describe('formatMonthLabel', () => {
  it('turns YYYY-MM into a month label', () => {
    expect(formatMonthLabel('2026-03')).toBe('Mar 2026')
  })
})
