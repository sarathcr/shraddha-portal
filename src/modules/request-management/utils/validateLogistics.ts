export const MAX_VENUE_LENGTH = 250

export interface LogisticsValues {
  venue: string
  startAt: Date | null
  endAt: Date | null
}

export type LogisticsErrors = Record<keyof LogisticsValues, string>

export type ScheduleField = Exclude<keyof LogisticsValues, 'venue'>

export const noLogisticsErrors = (): LogisticsErrors => ({ venue: '', startAt: '', endAt: '' })

/** The date pickers can hold partial input, so anything but a real date counts as missing. */
const isValidDate = (value: unknown): value is Date =>
  value instanceof Date && !isNaN(value.getTime())

const venueError = (venue: string): string => {
  const trimmed = venue?.trim() ?? ''
  if (!trimmed) return 'Venue is required'
  return trimmed.length > MAX_VENUE_LENGTH
    ? `Venue must not exceed ${MAX_VENUE_LENGTH} characters`
    : ''
}

/** Midnight is the pickers' default, so it means no time has been selected. */
const hasSelectedTime = (date: Date): boolean => date.getHours() !== 0 || date.getMinutes() !== 0

const startOfDay = (date: Date): number => new Date(date).setHours(0, 0, 0, 0)
const toMinute = (date: Date): number => new Date(date).setSeconds(0, 0)

export interface LogisticsRules {
  /** Rejects a start or end before the current minute. */
  disallowPast?: boolean
}

/** The checks each schedule field passes on its own, before the two are compared. */
const scheduleError = (
  date: Date | null,
  label: 'Start' | 'End',
  { disallowPast }: LogisticsRules,
): string => {
  if (!isValidDate(date)) return `${label} date and time is required`
  if (!hasSelectedTime(date)) return `Select a valid ${label.toLowerCase()} time`
  if (disallowPast && startOfDay(date) < startOfDay(new Date())) {
    return `${label} date cannot be in the past`
  }
  return disallowPast && toMinute(date) < toMinute(new Date())
    ? `${label} time cannot be in the past`
    : ''
}

const rangeError = (start: Date, end: Date): string => {
  if (startOfDay(end) < startOfDay(start)) return 'End date must be on or after the start date'
  const isSameDay = startOfDay(end) === startOfDay(start)
  return isSameDay && toMinute(end) <= toMinute(start)
    ? 'End time must be later than the start time'
    : ''
}

/** Per-field messages for the event logistics fields; empty strings mean valid. */
export function validateLogistics(
  { venue, startAt, endAt }: LogisticsValues,
  rules: LogisticsRules = {},
): LogisticsErrors {
  const errors = noLogisticsErrors()
  errors.venue = venueError(venue)
  errors.startAt = scheduleError(startAt, 'Start', rules)
  errors.endAt = scheduleError(endAt, 'End', rules)
  if (!errors.endAt && isValidDate(startAt) && isValidDate(endAt)) {
    errors.endAt = rangeError(startAt, endAt)
  }
  return errors
}
