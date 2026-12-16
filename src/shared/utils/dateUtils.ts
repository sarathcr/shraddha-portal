export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'N/A'
  const d = new Date(date)
  if (isNaN(d.getTime())) return 'N/A'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d)
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return 'N/A'
  const d = new Date(date)
  if (isNaN(d.getTime())) return 'N/A'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(d)
}

export function formatDateForAPI(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Local wall-clock time as `HH:mm:00`; seconds are not captured by the portal's pickers. */
export function formatTimeForAPI(date: Date | null | undefined): string {
  if (!date || isNaN(date.getTime())) return ''
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}:00`
}

/**
 * Formats a wall-clock date (`YYYY-MM-DD`, any time suffix ignored) and time (`HH:mm[:ss]`) with
 * no time zone conversion, e.g. "05 Dec 2026, 09:30 am". For venue schedules, not UTC timestamps.
 */
export function formatSchedule(date: string | null | undefined, time?: string | null): string {
  const day = /^(\d{4})-(\d{2})-(\d{2})/.exec(date ?? '')
  if (!day) return 'N/A'
  const clock = /^(\d{1,2}):(\d{2})/.exec(time ?? '')
  const value = new Date(+day[1]!, +day[2]! - 1, +day[3]!, +(clock?.[1] ?? 0), +(clock?.[2] ?? 0))

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(clock && { hour: '2-digit', minute: '2-digit', hour12: true }),
  }).format(value)
}

/**
 * Reads a wall-clock date (`YYYY-MM-DD`) and time (`HH:mm[:ss]`) as local time, with no time zone
 * conversion: the inverse of `formatDateForAPI` and `formatTimeForAPI`.
 */
export function parseWallClock(date?: string | null, time?: string | null): Date | null {
  const day = /^(\d{4})-(\d{2})-(\d{2})/.exec(date ?? '')
  const clock = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(time ?? '')
  if (!day || !clock) return null
  const [hours, minutes, seconds] = [clock[1], clock[2], clock[3] ?? '0'].map(Number)
  return new Date(+day[1]!, +day[2]! - 1, +day[3]!, hours, minutes, seconds)
}

/** Formats a wall-clock time (`HH:mm[:ss]`) with no time zone conversion, e.g. "09:30 am". */
export function formatScheduleTime(time: string | null | undefined): string {
  const clock = /^(\d{1,2}):(\d{2})/.exec(time ?? '')
  if (!clock) return 'N/A'

  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(2000, 0, 1, +clock[1]!, +clock[2]!))
}

export function formatDateForCommitteeAPI(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  return `${day}-${month}-${d.getFullYear()}`
}

export function parseDDMMYYYY(dateStr?: string | null): Date | null {
  if (!dateStr) return null
  const delimiter = dateStr.includes('/') ? '/' : dateStr.includes('-') ? '-' : null
  if (delimiter) {
    const parts = dateStr.split(delimiter)
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        // ISO format: YYYY-MM-DD or YYYY/MM/DD
        return new Date(dateStr)
      }
      // DD/MM/YYYY or DD-MM-YYYY
      const day = parseInt(parts[0], 10)
      const month = parseInt(parts[1], 10) - 1
      const year = parseInt(parts[2], 10)
      return new Date(year, month, day)
    }
  }
  return new Date(dateStr)
}

export function formatDateDDMMYYYY(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return typeof date === 'string' ? date : ''
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

export function formatLongDate(date: string | Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(d)
}

const HAS_TZ = /(Z|[+-]\d{2}:?\d{2})$/i

/** Parse a backend timestamp that is UTC but may lack a 'Z' suffix (.NET style, 7 fractional digits). */
export function parseUtc(value: string | Date): Date {
  if (value instanceof Date) return value
  const trimmed = value.trim().replace(/(\.\d{3})\d+/, '$1')
  return new Date(HAS_TZ.test(trimmed) ? trimmed : `${trimmed}Z`)
}

/** Format a UTC backend timestamp in IST, e.g. "06 Nov 2026, 02:47 pm". */
export function formatDateTimeIST(date: string | Date | null | undefined): string {
  if (!date) return 'N/A'
  const d = parseUtc(date)
  if (isNaN(d.getTime())) return 'N/A'

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d)
}

/**
 * Strictly reads a calendar date (`YYYY-MM-DD` or `DD-MM-YYYY`) as local midnight, so the day never
 * shifts with the time zone. Anything else, including impossible dates, is `null`.
 */
export function parseCalendarDate(value: string | null | undefined): Date | null {
  const text = value ?? ''
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const dayFirst = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text)
  const parts = iso ? iso.slice(1) : dayFirst?.slice(1).reverse()
  if (!parts) return null
  const [year, month, day] = parts.map(Number) as [number, number, number]
  const date = new Date(year, month - 1, day)
  // `Date` rolls impossible values over (31 February becomes March), so compare what it kept
  const isSame =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  return isSame ? date : null
}

/** Formats a calendar date as `MMM DD, YYYY`, e.g. "Jun 05, 1995"; empty when unavailable */
export function formatCalendarDate(value: string | null | undefined): string {
  const date = parseCalendarDate(value)
  if (!date) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date)
}

export function formatEventDate(date: string | Date | null | undefined): string {
  if (!date) return 'N/A'
  if (date instanceof Date) {
    if (Number.isNaN(date.getTime())) return 'N/A'
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
  }

  const iso = /^([12]\d{3})-(\d{2})-(\d{2})/.exec(date.trim())
  if (iso) {
    const localDate = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
    if (!Number.isNaN(localDate.getTime())) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(localDate)
    }
  }

  const dmy = /^([0-3]\d)[/-]([0-1]\d)[/-]([12]\d{3})/.exec(date.trim())
  if (dmy) {
    const localDate = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]))
    if (!Number.isNaN(localDate.getTime())) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(localDate)
    }
  }

  return 'N/A'
}

export function formatEventTime(time: string | null | undefined): string {
  if (!time) return 'N/A'
  const value = time.trim()
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(value)
  if (!match) return 'N/A'
  const hours = Number(match[1])
  const minutes = Number(match[2])
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 || 12
  return `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
}

export function formatEventDateTime(
  date: string | Date | null | undefined,
  time?: string | null,
): string {
  const formattedDate = formatEventDate(date)
  if (formattedDate === 'N/A') return formattedDate

  let resolvedTime = time?.trim() ?? ''
  if (!resolvedTime && typeof date === 'string') {
    const match = /T(\d{2}):(\d{2})/.exec(date)
    if (match) resolvedTime = `${match[1]}:${match[2]}`
  }

  if (!resolvedTime) return formattedDate
  const formattedTime = formatEventTime(resolvedTime)
  return formattedTime === 'N/A' ? formattedDate : `${formattedDate}, ${formattedTime}`
}
