import { describe, expect, it } from 'vitest'
import { selectableUsers } from './fundGroupMembership'

const user = (id: string, fundGroupId?: string | null) => ({
  id,
  name: id,
  email: `${id}@x.com`,
  ...(fundGroupId !== undefined && { fundGroupId }),
})

describe('selectableUsers', () => {
  const users = [user('a', 'fg-1'), user('b', 'fg-2'), user('c', null), user('d')]

  it('offers users in no fund group when creating', () => {
    expect(selectableUsers(users).map((u) => u.id)).toEqual(['c', 'd'])
  })

  it("keeps the edited group's own members", () => {
    expect(selectableUsers(users, 'fg-1').map((u) => u.id)).toEqual(['a', 'c', 'd'])
  })

  it('treats a missing fundGroupId as unassigned', () => {
    expect(selectableUsers([user('x')], null)).toHaveLength(1)
  })

  it('never offers Super Admins, by account id or by role', () => {
    const admins = [user('1'), { ...user('e'), role: 'Member, Super Admin' }]
    expect(selectableUsers([...users, ...admins]).map((u) => u.id)).toEqual(['c', 'd'])
  })

  it('keeps a Super Admin who is already in the edited group', () => {
    expect(selectableUsers([user('1', 'fg-1')], 'fg-1')).toHaveLength(1)
  })
})
