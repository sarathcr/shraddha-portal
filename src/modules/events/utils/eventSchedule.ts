import { parseUtc } from '@/shared/utils/dateUtils'

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

/**
 * Splits an API event timestamp (UTC, sometimes without the `Z`) into its IST date (`YYYY-MM-DD`)
 * and time (`HH:mm`). A separate time from the API is already wall-clock, so it is kept as sent.
 * Values that are only a date are returned unchanged.
 */
export function toEventSchedule(
  dateValue: string,
  explicitTime: string,
): { date: string; time: string } {
  if (!TIMESTAMP.test(dateValue)) return { date: dateValue, time: explicitTime }
  const instant = parseUtc(dateValue)
  if (Number.isNaN(instant.getTime())) return { date: dateValue, time: explicitTime }

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, value]),
  )
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: explicitTime || `${parts.hour}:${parts.minute}`,
  }
}
