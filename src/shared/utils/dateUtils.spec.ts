import { describe, it, expect, afterEach, vi } from 'vitest'
import {
  formatDate,
  formatDateTime,
  formatDateForAPI,
  formatTimeForAPI,
  formatSchedule,
  formatScheduleTime,
  parseDDMMYYYY,
  formatDateDDMMYYYY,
  formatLongDate,
  formatDateTimeIST,
  parseWallClock,
  parseCalendarDate,
  formatCalendarDate,
  formatEventDate,
  formatEventTime,
  formatEventDateTime,
} from './dateUtils'

describe('dateUtils', () => {
  describe('formatDate', () => {
    it('returns N/A for null or undefined', () => {
      expect(formatDate(null)).toBe('N/A')
      expect(formatDate(undefined)).toBe('N/A')
      expect(formatDate('')).toBe('N/A')
    })

    it('returns N/A for invalid date', () => {
      expect(formatDate('invalid-date')).toBe('N/A')
    })

    it('formats valid date correctly', () => {
      const formatted = formatDate('2026-10-11T12:00:00Z')
      expect(formatted).toContain('2026')
      expect(formatted).toContain('Oct')
    })
  })

  describe('formatDateTime', () => {
    it('returns N/A for null or invalid date', () => {
      expect(formatDateTime(null)).toBe('N/A')
      expect(formatDateTime('invalid')).toBe('N/A')
    })

    it('formats valid date with time', () => {
      const formatted = formatDateTime('2026-10-11T12:30:00Z')
      expect(formatted).toContain('2026')
    })
  })

  describe('formatDateForAPI', () => {
    it('returns empty string for null or invalid date', () => {
      expect(formatDateForAPI(null)).toBe('')
      expect(formatDateForAPI('invalid')).toBe('')
    })

    it('formats date as YYYY-MM-DD', () => {
      const date = new Date(2026, 9, 11) // Month is 0-indexed: 9 = Oct
      expect(formatDateForAPI(date)).toBe('2026-10-11')
    })
  })

  describe('parseDDMMYYYY', () => {
    it('returns null for empty string or null', () => {
      expect(parseDDMMYYYY(null)).toBeNull()
      expect(parseDDMMYYYY('')).toBeNull()
    })

    it('parses DD/MM/YYYY string correctly', () => {
      const parsed = parseDDMMYYYY('11/10/2026')
      expect(parsed).toBeInstanceOf(Date)
      expect(parsed?.getFullYear()).toBe(2026)
      expect(parsed?.getMonth()).toBe(9)
      expect(parsed?.getDate()).toBe(11)
    })

    it('parses standard ISO date string', () => {
      const parsed = parseDDMMYYYY('2026-10-11')
      expect(parsed).toBeInstanceOf(Date)
    })

    it('parses unformatted standard date string directly', () => {
      const parsed = parseDDMMYYYY('October 23 2026')
      expect(parsed).toBeInstanceOf(Date)
    })
  })

  describe('formatDateDDMMYYYY', () => {
    it('returns empty string for null', () => {
      expect(formatDateDDMMYYYY(null)).toBe('')
    })

    it('returns raw string for invalid date', () => {
      expect(formatDateDDMMYYYY('invalid')).toBe('invalid')
    })

    it('formats as DD/MM/YYYY', () => {
      const date = new Date(2026, 9, 11)
      expect(formatDateDDMMYYYY(date)).toBe('11/10/2026')
    })
  })

  describe('formatLongDate', () => {
    it('returns empty string for invalid date', () => {
      expect(formatLongDate('invalid-date')).toBe('')
    })

    it('formats full long date', () => {
      const date = new Date(2026, 9, 11)
      const formatted = formatLongDate(date)
      expect(formatted).toContain('October')
      expect(formatted).toContain('2026')
    })
  })

  describe('formatTimeForAPI', () => {
    it('returns an empty string for missing or invalid input', () => {
      expect(formatTimeForAPI(null)).toBe('')
      expect(formatTimeForAPI(undefined)).toBe('')
      expect(formatTimeForAPI(new Date('invalid'))).toBe('')
    })

    it('formats local time as HH:mm:00, dropping seconds', () => {
      expect(formatTimeForAPI(new Date(2026, 11, 5, 9, 5, 42))).toBe('09:05:00')
      expect(formatTimeForAPI(new Date(2026, 11, 5, 17, 0))).toBe('17:00:00')
      expect(formatTimeForAPI(new Date(2026, 11, 5, 0, 0))).toBe('00:00:00')
    })
  })

  describe('formatSchedule', () => {
    it('returns N/A without a usable date', () => {
      expect(formatSchedule(null)).toBe('N/A')
      expect(formatSchedule('', '09:30:00')).toBe('N/A')
      expect(formatSchedule('soon')).toBe('N/A')
    })

    it('shows the wall-clock values without time zone conversion', () => {
      expect(formatSchedule('2026-12-05', '09:30:00').toLowerCase()).toBe('05 dec 2026, 09:30 am')
      expect(formatSchedule('2026-12-05T00:00:00', '17:00').toLowerCase()).toBe(
        '05 dec 2026, 05:00 pm',
      )
    })

    it('shows only the date when there is no time', () => {
      expect(formatSchedule('2026-12-05', null)).toBe('05 Dec 2026')
    })
  })

  describe('formatScheduleTime', () => {
    it('returns N/A without a usable time', () => {
      expect(formatScheduleTime(null)).toBe('N/A')
      expect(formatScheduleTime('noon')).toBe('N/A')
    })

    it('shows the wall-clock time in 12-hour form', () => {
      expect(formatScheduleTime('09:30:00').toLowerCase()).toBe('09:30 am')
      expect(formatScheduleTime('17:00').toLowerCase()).toBe('05:00 pm')
    })
  })

  describe('formatDateTimeIST', () => {
    it('returns N/A for empty or invalid input', () => {
      expect(formatDateTimeIST(null)).toBe('N/A')
      expect(formatDateTimeIST('invalid')).toBe('N/A')
    })

    it('treats offset-less backend timestamps as UTC and converts to IST', () => {
      expect(formatDateTimeIST('2026-11-06T09:17:24.8011345').toLowerCase()).toBe(
        '06 nov 2026, 02:47 pm',
      )
    })

    it('respects an explicit Z suffix', () => {
      expect(formatDateTimeIST('2026-11-06T09:17:24Z').toLowerCase()).toBe('06 nov 2026, 02:47 pm')
    })
  })

  describe('parseWallClock', () => {
    it('reads the values as local wall-clock time', () => {
      expect(parseWallClock('2026-12-05', '09:30:00')).toEqual(new Date(2026, 11, 5, 9, 30))
    })

    it('round-trips with the API formatters', () => {
      const parsed = parseWallClock('2026-01-31', '23:45:00')!
      expect([formatDateForAPI(parsed), formatTimeForAPI(parsed)]).toEqual([
        '2026-01-31',
        '23:45:00',
      ])
    })

    it.each([
      ['', '09:30:00'],
      ['2026-12-05', null],
      ['05-12-2026', '09:30'],
    ])('returns null for %s %s', (date, time) => {
      expect(parseWallClock(date, time)).toBeNull()
    })
  })

  describe('formatEventDate', () => {
    it('returns N/A for null or undefined', () => {
      expect(formatEventDate(null)).toBe('N/A')
      expect(formatEventDate(undefined)).toBe('N/A')
      expect(formatEventDate('')).toBe('N/A')
    })

    it('returns N/A for invalid date', () => {
      expect(formatEventDate('invalid-date')).toBe('N/A')
    })

    it('formats valid event date correctly', () => {
      const formatted = formatEventDate('2026-10-11T12:00:00Z')
      expect(formatted).toContain('2026')
      expect(formatted).toContain('Oct')
    })
  })

  describe('formatEventTime', () => {
    it('returns N/A for null or invalid time', () => {
      expect(formatEventTime(null)).toBe('N/A')
      expect(formatEventTime('invalid')).toBe('N/A')
    })

    it('formats valid event time', () => {
      const formatted = formatEventTime('12:30:00')
      expect(formatted).toContain('12')
      expect(formatted).toContain('PM')
    })
  })

  describe('formatEventDateTime', () => {
    it('returns N/A for null or invalid date/time', () => {
      expect(formatEventDateTime(null)).toBe('N/A')
      expect(formatEventDateTime('invalid')).toBe('N/A')
    })

    it('formats valid event date with time', () => {
      const formatted = formatEventDateTime('2026-10-11T12:30:00Z')
      expect(formatted).toContain('2026')
      expect(formatted).toContain('Oct')
      expect(formatted).toContain('12:30 PM')
    })
  })

  describe('event date and time formatting', () => {
    it('formats ISO dates as Jan 1, 2026', () => {
      expect(formatEventDate('2026-01-01')).toBe('Jan 1, 2026')
    })

    it('formats 24-hour times with AM/PM', () => {
      expect(formatEventTime('09:30')).toBe('09:30 AM')
      expect(formatEventTime('17:00')).toBe('05:00 PM')
    })

    it('combines event dates and times', () => {
      expect(formatEventDateTime('2026-01-01', '17:00')).toBe('Jan 1, 2026, 05:00 PM')
    })
  })
})

describe('calendar dates', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each(['2020-06-05', '05-06-2020'])('reads %s as local 5 June 2020', (value) => {
    expect(parseCalendarDate(value)).toEqual(new Date(2020, 5, 5))
    expect(formatCalendarDate(value)).toBe('Jun 05, 2020')
  })

  it.each([
    null,
    undefined,
    '',
    'not-a-date',
    '2020/06/15',
    '5-6-2020',
    '2020-06-15T00:00:00',
    '31-02-2020',
    '2021-02-29',
    '2020-13-01',
  ])('treats %j as unavailable', (value) => {
    expect(parseCalendarDate(value)).toBeNull()
    expect(formatCalendarDate(value)).toBe('')
  })

  it('keeps the day in a time zone behind UTC', () => {
    vi.stubEnv('TZ', 'America/Los_Angeles')
    expect(new Date(2020, 0, 1).getTimezoneOffset()).toBeGreaterThan(0)
    expect(formatCalendarDate('1995-06-15')).toBe('Jun 15, 1995')
    expect(parseCalendarDate('1995-06-15')?.getDate()).toBe(15)
  })
})
