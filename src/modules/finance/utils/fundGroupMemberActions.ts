import type { FundCollectionUser } from '../types/fundGroup.types'

export type FundGroupMemberAction = 'edit' | 'delete' | 'history'

export interface FundGroupMemberActionItem {
  action: FundGroupMemberAction
  label: string
  icon: string
  disabled: boolean
  /** Why the action is disabled */
  reason?: string
}

export const COORDINATOR_DELETE_REASON = 'Make another member the coordinator first.'
export const LAST_MEMBER_DELETE_REASON = 'A fund group needs at least one member.'

interface MemberActionContext {
  coordinatorId: string | null
  memberCount: number
  canUpdate: boolean
  canDelete: boolean
}

const deleteReason = (member: FundCollectionUser, ctx: MemberActionContext): string | undefined => {
  if (member.id === ctx.coordinatorId) return COORDINATOR_DELETE_REASON
  if (ctx.memberCount <= 1) return LAST_MEMBER_DELETE_REASON
  return undefined
}

/**
 * Row actions on the fund group details page: Edit (update permission), Delete (delete
 * permission; disabled for the coordinator and the only member) and History (everyone).
 */
export const fundGroupMemberActions = (
  member: FundCollectionUser,
  ctx: MemberActionContext,
): FundGroupMemberActionItem[] => {
  const items: FundGroupMemberActionItem[] = []
  if (ctx.canUpdate)
    items.push({ action: 'edit', label: 'Edit', icon: 'pi pi-pencil', disabled: false })
  if (ctx.canDelete) {
    const reason = deleteReason(member, ctx)
    items.push({
      action: 'delete',
      label: 'Delete',
      icon: 'pi pi-trash',
      disabled: Boolean(reason),
      ...(reason && { reason }),
    })
  }
  items.push({ action: 'history', label: 'History', icon: 'pi pi-history', disabled: false })
  return items
}
