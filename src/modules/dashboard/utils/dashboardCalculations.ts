import type {
  DashboardEventDto,
  DashboardEventStatus,
  FinanceMonthDto,
} from '../types/dashboard.types'

/** Percentage change from `previous` to `current`; `null` when there is no baseline */
export function percentChange(current: number, previous: number): number | null {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

/** `+8.5%` / `-3.2%`; empty when there is no baseline */
export function formatPercent(change: number | null): string {
  if (change === null) return ''
  const rounded = Math.round(change * 10) / 10
  return `${rounded > 0 ? '+' : ''}${rounded}%`
}

export const sumSeries = (values: number[]): number =>
  values.reduce((total, value) => total + value, 0)

export function sumMonths(months: FinanceMonthDto[], key: Exclude<keyof FinanceMonthDto, 'month'>) {
  return sumSeries(months.map((month) => month[key]))
}

const trimmed = (value: number): string => String(Number(value.toFixed(2)))

/** Indian-style amount: `₹ 1.24 L`, `₹ 2.5 Cr`, `₹ 12,500` */
export function formatInr(amount: number): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1e7) return `${sign}₹ ${trimmed(abs / 1e7)} Cr`
  if (abs >= 1e5) return `${sign}₹ ${trimmed(abs / 1e5)} L`
  return `${sign}₹ ${abs.toLocaleString('en-IN')}`
}

const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/**
 * Status shown for an event. Only `Scheduled` is derived from the dates;
 * every other status is kept whatever the dates are.
 */
export function deriveEventStatus(
  event: Pick<DashboardEventDto, 'status' | 'startDate' | 'endDate'>,
  now: Date,
): DashboardEventStatus {
  if (event.status !== 'Scheduled') return event.status
  const today = dayKey(now)
  if (event.endDate.slice(0, 10) < today) return 'Completed'
  if (event.startDate.slice(0, 10) <= today) return 'Ongoing'
  return 'Upcoming'
}

/** `2026-03` -> `Mar 2026` (month names are fixed so output never depends on the locale) */
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
export function formatMonthLabel(month: string): string {
  const [year, index] = month.split('-')
  return `${MONTH_NAMES[Number(index) - 1] ?? month} ${year}`
}
