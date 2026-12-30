import { describe, expect, it } from 'vitest'
import { committeeSchema } from './committeeSchema'

const y = new Date().getFullYear()
const member = (n: number) => ({ userId: `u${n}`, roleId: `r${n}` })
const base = {
  startDate: new Date(y, 3, 1),
  endDate: new Date(y + 1, 3, 1),
  coreMembers: [member(1), member(2), member(3)],
  executiveMembers: [member(4)],
}
const others = [{ startDate: new Date(y - 2, 3, 1), endDate: new Date(y, 2, 31) }]
const valid = (v: object, periods = others) => committeeSchema(periods).isValid({ ...base, ...v })

describe('committeeSchema', () => {
  it('accepts exactly three core members', async () => {
    expect(await valid({})).toBe(true)
  })
  it('rejects none and two core members', async () => {
    expect(await valid({ coreMembers: [] })).toBe(false)
    expect(await valid({ coreMembers: [member(1), member(2)] })).toBe(false)
  })
  it('rejects a core member without a user', async () => {
    expect(await valid({ coreMembers: [member(1), member(2), { userId: '', roleId: 'r3' }] })).toBe(
      false,
    )
  })
  it('requires a start date', async () => {
    expect(await valid({ startDate: null })).toBe(false)
  })
  it('rejects overlapping periods, including shared boundary dates', async () => {
    expect(await valid({ startDate: new Date(y - 1, 0, 1) })).toBe(false)
    expect(await valid({ startDate: new Date(y, 2, 31), endDate: new Date(y + 1, 2, 31) })).toBe(
      false,
    )
  })
  it('requires the end year to be exactly one more than the start year', async () => {
    expect(await valid({ endDate: new Date(y + 2, 3, 1) })).toBe(false)
  })
  it('rejects a period longer than 1 year but accepts exactly 1 year', async () => {
    expect(await valid({ endDate: new Date(y + 1, 3, 2) })).toBe(false)
    expect(await valid({ startDate: new Date(y, 3, 1), endDate: new Date(y + 1, 11, 31) })).toBe(
      false,
    )
    expect(await valid({ endDate: new Date(y + 1, 3, 1) })).toBe(true)
    expect(await valid({ endDate: new Date(y + 1, 2, 31) })).toBe(false)
  })
  it('accepts non-overlapping periods', async () => {
    expect(await valid({})).toBe(true)
  })
  it('does not flag a committee against itself when its own period is excluded', async () => {
    expect(
      await valid({ startDate: new Date(y - 2, 3, 1), endDate: new Date(y - 1, 3, 1) }, []),
    ).toBe(true)
  })
})
