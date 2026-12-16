import { afterEach, describe, expect, it, vi } from 'vitest'
import { noLogisticsErrors, validateLogistics } from './validateLogistics'

const at = (day: number, hour: number, minute = 0, second = 0) =>
  new Date(2026, 11, day, hour, minute, second)

const valid = { venue: 'Main Hall', startAt: at(12, 10), endAt: at(12, 18) }

describe('validateLogistics', () => {
  it('accepts complete values', () => {
    expect(validateLogistics(valid)).toEqual(noLogisticsErrors())
  })

  it('requires every field, treating a blank venue as missing', () => {
    expect(validateLogistics({ venue: '   ', startAt: null, endAt: null })).toEqual({
      venue: 'Venue is required',
      startAt: 'Start date and time is required',
      endAt: 'End date and time is required',
    })
  })

  it('treats anything but a valid date as missing', () => {
    const partial = '12-12' as unknown as Date
    const errors = validateLogistics({ ...valid, startAt: partial, endAt: new Date('x') })
    expect(errors.startAt).toBe('Start date and time is required')
    expect(errors.endAt).toBe('End date and time is required')
  })

  it('allows 250 characters of venue after trimming, but not 251', () => {
    expect(validateLogistics({ ...valid, venue: ` ${'v'.repeat(250)} ` }).venue).toBe('')
    expect(validateLogistics({ ...valid, venue: 'v'.repeat(251) }).venue).toBe(
      'Venue must not exceed 250 characters',
    )
  })

  it('rejects midnight as an unselected time', () => {
    const errors = validateLogistics({ ...valid, startAt: at(12, 0), endAt: at(13, 0, 0, 30) })
    expect(errors.startAt).toBe('Select a valid start time')
    expect(errors.endAt).toBe('Select a valid end time')
  })

  it('accepts a time one minute after midnight', () => {
    expect(validateLogistics({ ...valid, startAt: at(12, 0, 1) }).startAt).toBe('')
  })

  it('rejects an end date before the start date', () => {
    expect(validateLogistics({ ...valid, endAt: at(11, 18) }).endAt).toBe(
      'End date must be on or after the start date',
    )
  })

  it.each([
    ['equal', at(12, 10)],
    ['equal to the minute', at(12, 10, 0, 59)],
    ['earlier', at(12, 9)],
  ])('rejects a same-day end time that is %s', (_name, endAt) => {
    expect(validateLogistics({ ...valid, endAt }).endAt).toBe(
      'End time must be later than the start time',
    )
  })

  it('accepts a same-day end one minute later', () => {
    expect(validateLogistics({ ...valid, endAt: at(12, 10, 1) }).endAt).toBe('')
  })

  it('accepts a later date with an earlier clock time', () => {
    expect(validateLogistics({ venue: 'Hall', startAt: at(12, 18), endAt: at(13, 9) })).toEqual(
      noLogisticsErrors(),
    )
  })

  describe.each([
    ['startAt', 'Start', 'start'],
    ['endAt', 'End', 'end'],
  ] as const)('%s with past values disallowed', (field, label, word) => {
    const errorFor = (date: Date) => {
      vi.useFakeTimers({ now: at(12, 15) })
      const values = { venue: 'Hall', startAt: at(12, 15), endAt: at(20, 18), [field]: date }
      return validateLogistics(values, { disallowPast: true })[field]
    }

    afterEach(() => {
      vi.useRealTimers()
    })

    it('rejects a date before today', () => {
      expect(errorFor(at(11, 23, 59))).toBe(`${label} date cannot be in the past`)
    })

    it('rejects an earlier time today', () => {
      expect(errorFor(at(12, 14, 59))).toBe(`${label} time cannot be in the past`)
    })

    it('asks for a time when today still has the default midnight', () => {
      expect(errorFor(at(12, 0))).toBe(`Select a valid ${word} time`)
    })

    it.each([
      ['later today', at(12, 16)],
      ['on a later day', at(13, 16)],
    ])('accepts a value %s', (_name, date) => {
      expect(errorFor(date)).toBe('')
    })
  })

  it('accepts a start in the current minute', () => {
    vi.useFakeTimers({ now: at(12, 10, 0, 30) })
    expect(validateLogistics(valid, { disallowPast: true })).toEqual(noLogisticsErrors())
    vi.useRealTimers()
  })

  it('allows past values by default', () => {
    const past = { ...valid, startAt: new Date(2020, 0, 1, 10), endAt: new Date(2020, 0, 1, 18) }
    expect(validateLogistics(past)).toEqual(noLogisticsErrors())
  })
})
