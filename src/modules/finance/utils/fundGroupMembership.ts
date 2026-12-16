import type { FundCollectionUser } from '../types/fundGroup.types'

/**
 * Users that can be members of a fund group: those in no group, plus the members of
 * `currentGroupId` itself when editing. A user belongs to at most one fund group.
 */
export const selectableUsers = (
  users: FundCollectionUser[],
  currentGroupId?: string | null,
): FundCollectionUser[] =>
  users.filter((user) => !user.fundGroupId || user.fundGroupId === currentGroupId)

export const NO_SELECTABLE_USERS = 'All users already belong to a fund group.'
