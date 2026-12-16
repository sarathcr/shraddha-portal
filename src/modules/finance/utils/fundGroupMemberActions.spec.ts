import { describe, expect, it } from 'vitest'
import {
  COORDINATOR_DELETE_REASON,
  LAST_MEMBER_DELETE_REASON,
  fundGroupMemberActions,
} from './fundGroupMemberActions'

const member = (id: string) => ({ id, name: id, email: `${id}@x.com` })
const ctx = { coordinatorId: 'c', memberCount: 3, canUpdate: true, canDelete: true }
const summary = (items: ReturnType<typeof fundGroupMemberActions>) =>
  items.map((item) => `${item.action}${item.disabled ? ':disabled' : ''}`)

describe('fundGroupMemberActions', () => {
  it('offers Edit, Delete and History with update and delete permission', () => {
    expect(summary(fundGroupMemberActions(member('m'), ctx))).toEqual(['edit', 'delete', 'history'])
  })

  it('offers only History without update or delete permission', () => {
    const readOnly = { ...ctx, canUpdate: false, canDelete: false }
    expect(summary(fundGroupMemberActions(member('m'), readOnly))).toEqual(['history'])
  })

  it('leaves out each action its permission does not allow', () => {
    expect(summary(fundGroupMemberActions(member('m'), { ...ctx, canDelete: false }))).toEqual([
      'edit',
      'history',
    ])
    expect(summary(fundGroupMemberActions(member('m'), { ...ctx, canUpdate: false }))).toEqual([
      'delete',
      'history',
    ])
  })

  it('disables Delete for the coordinator, with the reason', () => {
    const del = fundGroupMemberActions(member('c'), ctx).find((i) => i.action === 'delete')
    expect(del).toMatchObject({ disabled: true, reason: COORDINATOR_DELETE_REASON })
  })

  it('disables Delete for the only member, with the reason', () => {
    const only = { ...ctx, coordinatorId: 'other', memberCount: 1 }
    const del = fundGroupMemberActions(member('m'), only).find((i) => i.action === 'delete')
    expect(del).toMatchObject({ disabled: true, reason: LAST_MEMBER_DELETE_REASON })
  })
})
