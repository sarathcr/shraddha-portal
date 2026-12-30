import { describe, expect, it } from 'vitest'
import { displayRoles, roleBadgeTone, isOnlyNormalUser } from './roleBadge'

describe('roleBadgeTone', () => {
  it.each([
    ['Admin', 'brand'],
    ['AdminHR', 'brand'],
    ['Normal User', 'neutral'],
    ['Manager', 'warning'],
  ] as const)('%s → %s', (role, tone) => {
    expect(roleBadgeTone(role)).toBe(tone)
  })
})

describe('displayRoles', () => {
  const byName = (name: string) => name

  it('keeps Normal User alongside other roles, listed last', () => {
    expect(displayRoles(['Normal User', 'Manager'], byName)).toEqual(['Manager', 'Normal User'])
  })

  it('matches Normal User regardless of spacing or case', () => {
    expect(displayRoles(['NormalUser', 'Manager'], byName)).toEqual(['Manager', 'NormalUser'])
    expect(displayRoles(['normal user', 'Admin'], byName)).toEqual(['Admin', 'normal user'])
  })

  it('drops duplicate and blank roles', () => {
    expect(displayRoles(['Admin', 'Admin', '', 'Manager'], byName)).toEqual(['Admin', 'Manager'])
  })

  it('keeps Normal User when it is the only role', () => {
    expect(displayRoles(['Normal User'], byName)).toEqual(['Normal User'])
  })

  it('returns an empty list unchanged', () => {
    expect(displayRoles([], byName)).toEqual([])
  })

  it('works with role objects through the name accessor', () => {
    const roles = [
      { roleId: '1', role: 'Normal User' },
      { roleId: '2', role: 'Admin' },
    ]
    expect(displayRoles(roles, (r) => r.role)).toEqual([
      { roleId: '2', role: 'Admin' },
      { roleId: '1', role: 'Normal User' },
    ])
  })
})

describe('isOnlyNormalUser', () => {
  it.each([
    [['Normal User'], true],
    [['NormalUser', 'normal user'], true],
    [[], true],
    [['Normal User', 'President'], false],
    [['Normal User, President'], false],
    [['Admin'], false],
  ])('%j is %s', (roles, expected) => expect(isOnlyNormalUser(roles)).toBe(expected))
})
