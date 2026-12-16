import { describe, expect, it } from 'vitest'
import {
  buildUserPayload,
  getRoleIdsForComparison,
  hasUserChanges,
  normalizeDOB,
} from './userHelpers'
import type { User } from '../types/user.types'

describe('userHelpers', () => {
  const original: User = {
    id: 'u1',
    name: 'Nisha Rao',
    employeeId: 'IN284',
    email: 'nisha@example.com',
    dob: '1991-06-14',
    teamId: 'team-1',
    roles: [{ role: 'Manager', roleId: 'role-1' }],
    isActive: true,
  }

  it('normalizes date and role values for comparison', () => {
    expect(normalizeDOB('14-06-1991')).toBe('1991-06-14')
    expect(getRoleIdsForComparison(original)).toEqual(['role-1'])
    expect(
      hasUserChanges(
        original,
        {
          name: 'Nisha Rao',
          employeeId: 'IN284',
          email: 'nisha@example.com',
          dob: '14-06-1991',
          team: 'Operations',
        },
        'Operations',
        ['role-1'],
        true,
      ),
    ).toBe(false)
  })

  it('treats a changed designation as a change, and a missing one as empty', () => {
    const edited = (designation: string) =>
      hasUserChanges(
        original,
        { ...original, designation, dob: '14-06-1991', team: 'Operations' },
        'Operations',
        ['role-1'],
        true,
      )
    expect(edited('')).toBe(false)
    expect(edited('Lead Engineer')).toBe(true)
  })

  it('builds the edited payload while preserving its status and team when omitted', () => {
    expect(buildUserPayload(original, { name: 'Nisha R.' }, ['role-2'])).toMatchObject({
      id: 'u1',
      name: 'Nisha R.',
      roles: ['role-2'],
      teamId: 'team-1',
      isActive: true,
    })
  })
})
