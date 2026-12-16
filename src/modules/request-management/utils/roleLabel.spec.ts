import { describe, expect, it } from 'vitest'
import { getRoleLabel } from './roleLabel'

const r = (...names: string[]) => names.map((roleName, i) => ({ id: i + 1, roleName }))

describe('getRoleLabel', () => {
  it.each([
    [['Normal User', 'President', 'Super Admin'], 'President, Super Admin'],
    [['Normal User', 'Super Admin'], 'Super Admin'],
    [['Normal User'], 'Normal User'],
    [['Super Admin'], 'Super Admin'],
    [['  normal user ', 'President'], 'President'],
    [['Super Admin', 'President', 'Super Admin', 'Normal User'], 'Super Admin, President'],
    [['Normal User', 'normal user'], 'Normal User'],
    [['  ', 'President'], 'President'],
  ])('%j -> %s', (names, expected) => {
    expect(getRoleLabel(r(...names))).toBe(expected)
  })

  it.each([[[]], [null], [undefined]])('hides the label for %j', (roles) => {
    expect(getRoleLabel(roles)).toBeUndefined()
  })

  it('prefers role id 19 as Normal User', () => {
    expect(
      getRoleLabel([
        { id: 19, roleName: 'Member' },
        { id: 2, roleName: 'Admin' },
      ]),
    ).toBe('Admin')
  })
})
