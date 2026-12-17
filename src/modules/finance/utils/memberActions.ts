import type { FundGroupCollectionDto, MemberContributionDto } from '../types/fundCollection.types'

export type MemberAction = 'add' | 'mark-paid' | 'mark-not-paid' | 'edit' | 'delete' | 'remove-mark'

const LABELS: Record<MemberAction, { label: string; icon: string }> = {
  add: { label: 'Add Amount', icon: 'pi pi-plus' },
  'mark-paid': { label: 'Mark as Paid', icon: 'pi pi-check-circle' },
  'mark-not-paid': { label: 'Mark as Not Paid', icon: 'pi pi-ban' },
  edit: { label: 'Edit Amount', icon: 'pi pi-pencil' },
  delete: { label: 'Delete Amount', icon: 'pi pi-trash' },
  'remove-mark': { label: 'Remove Mark', icon: 'pi pi-undo' },
}

/**
 * Row actions by member status: Pending → Add Amount, Mark as Paid and Mark as Not Paid (update permission),
 * Paid → Edit Amount (update) and Delete Amount (delete), Marked as paid or Not Paid → Remove Mark (delete).
 * None once a transfer is awaiting the Treasurer's approval or approved.
 */
export const memberActions = (
  group: FundGroupCollectionDto,
  member: MemberContributionDto,
  access: { canEdit: boolean; canDelete: boolean },
): MemberAction[] => {
  if (group.transferStatus !== 'not-transferred') return []
  const allowed: [MemberAction, boolean][] =
    member.status === 'pending'
      ? [
          ['add', access.canEdit],
          ['mark-paid', access.canEdit],
          ['mark-not-paid', access.canEdit],
        ]
      : member.status === 'paid'
        ? [
            ['edit', access.canEdit],
            ['delete', access.canDelete],
          ]
        : [['remove-mark', access.canDelete]]
  return allowed.filter(([, ok]) => ok).map(([action]) => action)
}

export const memberActionLabel = (action: MemberAction) => LABELS[action]
