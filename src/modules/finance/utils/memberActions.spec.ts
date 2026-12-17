import { describe, expect, it } from 'vitest'
import { memberActionLabel, memberActions } from './memberActions'
import { fundGroupCollectionsSample } from '@/stories/fixtures/fundCollection.sample'

const [open, ready, transferred] = fundGroupCollectionsSample as [
  (typeof fundGroupCollectionsSample)[0],
  (typeof fundGroupCollectionsSample)[0],
  (typeof fundGroupCollectionsSample)[0],
]
const all = { canEdit: true, canDelete: true }

describe('memberActions', () => {
  it('offers actions by member status', () => {
    expect(memberActions(open, open.members[0]!, all)).toEqual([
      'add',
      'mark-paid',
      'mark-not-paid',
    ])
    expect(memberActions(open, open.members[1]!, all)).toEqual(['edit', 'delete'])
    expect(memberActions(ready, ready.members[1]!, all)).toEqual(['remove-mark'])
  })

  it('follows update and delete permissions', () => {
    const editOnly = { canEdit: true, canDelete: false }
    expect(memberActions(open, open.members[1]!, editOnly)).toEqual(['edit'])
    expect(memberActions(ready, ready.members[1]!, editOnly)).toEqual([])
    const deleteOnly = { canEdit: false, canDelete: true }
    expect(memberActions(open, open.members[0]!, deleteOnly)).toEqual([])
  })

  it('offers nothing once a transfer is awaiting approval or transferred', () => {
    expect(memberActions(transferred, transferred.members[0]!, all)).toEqual([])
    const awaiting = { ...open, transferStatus: 'awaiting-approval' as const }
    expect(memberActions(awaiting, open.members[0]!, all)).toEqual([])
    // A rejected transfer leaves the group Not transferred, so its actions return
    expect(
      memberActions({ ...open, transferStatus: 'not-transferred' }, open.members[0]!, all),
    ).toEqual(['add', 'mark-paid', 'mark-not-paid'])
  })

  it('offers Remove Mark for a not paid member', () => {
    const notPaid = { ...open.members[0]!, status: 'marked-not-paid' as const }
    expect(memberActions(open, notPaid, all)).toEqual(['remove-mark'])
    expect(memberActions(open, notPaid, { canEdit: true, canDelete: false })).toEqual([])
  })

  it('labels each action', () => {
    expect(memberActionLabel('mark-not-paid')).toEqual({
      label: 'Mark as Not Paid',
      icon: 'pi pi-ban',
    })
    expect(memberActionLabel('mark-paid')).toEqual({
      label: 'Mark as Paid',
      icon: 'pi pi-check-circle',
    })
    expect(memberActionLabel('remove-mark').label).toBe('Remove Mark')
  })
})
