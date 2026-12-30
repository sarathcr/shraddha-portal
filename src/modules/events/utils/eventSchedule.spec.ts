import { describe, expect, it } from 'vitest'
import { toEventSchedule } from './eventSchedule'

describe('toEventSchedule', () => {
  it.each([
    ['UTC timestamp', '2026-11-27T03:30:00Z', '', '2026-11-27', '09:00'],
    ['UTC timestamp without Z', '2026-11-27T03:30:00', '', '2026-11-27', '09:00'],
    ['timestamp on the previous UTC day', '2026-11-26T20:30:00Z', '', '2026-11-27', '02:00'],
    ['separate time', '2026-11-26T20:30:00Z', '02:00:00', '2026-11-27', '02:00:00'],
    ['midnight date with a separate time', '2026-11-27T00:00:00', '14:00', '2026-11-27', '14:00'],
    ['date only', '2026-11-27', '14:00', '2026-11-27', '14:00'],
    ['missing date', '', '', '', ''],
  ])('reads a %s', (_name, date, time, expectedDate, expectedTime) => {
    expect(toEventSchedule(date, time)).toEqual({ date: expectedDate, time: expectedTime })
  })
})
