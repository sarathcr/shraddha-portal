import { describe, expect, it } from 'vitest'
import {
  deriveCommitteeYear,
  filterAllowedCommitteeUsers,
  formatRoleName,
  getMandatoryRoleIds,
  withMandatoryRoles,
  getMissingRequiredRoleNames,
} from './committeeFormHelpers'

describe('formatRoleName', () => {
  it('spaces PascalCase names', () => {
    expect(formatRoleName('AssistantTreasurer')).toBe('Assistant Treasurer')
  })
  it('leaves spaced and single-word names unchanged', () => {
    expect(formatRoleName('Assistant Treasurer')).toBe('Assistant Treasurer')
    expect(formatRoleName('President')).toBe('President')
  })
})

describe('deriveCommitteeYear', () => {
  it('uses start and end year', () => {
    expect(deriveCommitteeYear(new Date(2025, 3, 1), new Date(2027, 2, 31))).toBe('2025-2027')
  })
  it('is empty without both dates', () => {
    expect(deriveCommitteeYear(null, new Date())).toBe('')
  })
})

describe('mandatory core roles', () => {
  const roles = [
    { label: 'Treasurer', value: 't' },
    { label: 'AssistantTreasurer', value: 'at' },
    { label: 'President', value: 'p' },
    { label: 'Secretary', value: 's' },
  ]

  it('finds President, Secretary and Treasurer in that order', () => {
    expect(getMandatoryRoleIds(roles)).toEqual(['p', 's', 't'])
  })

  it('puts missing mandatory roles first and keeps the rest', () => {
    expect(withMandatoryRoles(['at', 's'], ['p', 's', 't'])).toEqual(['p', 's', 't', 'at'])
  })

  it('returns the same array when nothing is missing', () => {
    const selected = ['at', 'p', 's', 't']
    expect(withMandatoryRoles(selected, ['p', 's', 't'])).toBe(selected)
  })
})

describe('filterAllowedCommitteeUsers', () => {
  const user = (id: string, extra: Record<string, unknown> = {}) =>
    ({ id, userId: id, name: `User ${id}`, ...extra }) as never

  it('lists users without roles, and roles sent as strings or under `role`', () => {
    const result = filterAllowedCommitteeUsers([
      user('a'),
      user('b', { roles: null }),
      user('c', { roles: [] }),
      user('d', { roles: ['Employee'] }),
      user('e', { role: [{ role: 'Employee', roleId: 'r' }] }),
      user('f', { roles: [{ role: 'Employee', roleId: 'r' }] }),
    ])
    expect(result.map((u) => u.value)).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
  })

  it('leaves out Admin HR, Directors and Delivery Managers in any role shape', () => {
    const result = filterAllowedCommitteeUsers([
      user('a', { roles: [{ role: 'Admin HR', roleId: 'r' }] }),
      user('b', { roles: ['Director'] }),
      user('c', { role: [{ role: 'DeliveryManager', roleId: 'r' }] }),
      user('d', { roles: [{ role: 'Employee', roleId: 'r' }] }),
    ])
    expect(result).toEqual([{ label: 'User d', value: 'd' }])
  })
})

describe('filterAllowedCommitteeUsers and the Super Admin', () => {
  it('leaves out the account with id 1, even without a role, and any Super Admin role', () => {
    const result = filterAllowedCommitteeUsers([
      { id: '1', userId: '1', name: 'Super Admin' },
      { id: '2', userId: '2', name: 'Second Admin', roles: [{ role: 'SuperAdmin', roleId: 'r' }] },
      { id: '11', userId: '11', name: 'Member' },
    ])
    expect(result).toEqual([{ label: 'Member', value: '11' }])
  })
})

describe('getMissingRequiredRoleNames', () => {
  const roles = (...names: string[]) => names.map((label) => ({ label }))

  it.each([
    [['President', 'Secretary', 'Treasurer', 'Executive Committee Member'], []],
    [['President', 'Secretary', 'ExecutiveCommitteeMember'], ['Treasurer']],
    [['treasurer', 'PRESIDENT'], ['Secretary']],
    [[], ['President', 'Secretary', 'Treasurer']],
  ])('for %j returns %j', (existing, missing) => {
    expect(getMissingRequiredRoleNames(roles(...existing))).toEqual(missing)
  })
})
