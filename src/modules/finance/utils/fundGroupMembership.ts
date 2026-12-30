import { isSuperAdminAccount } from '@/shared/utils/roleBadge'
import type { FundCollectionUser } from '../types/fundGroup.types'

/** `role` may list several roles, comma-separated */
const isSuperAdmin = (user: FundCollectionUser): boolean =>
  isSuperAdminAccount(user.id, (user.role ?? '').split(','))

/**
 * Users that can be members of a fund group: those in no group, plus the members of
 * `currentGroupId` itself when editing. A user belongs to at most one fund group. Super Admins are
 * never offered, but one already in the edited group stays so saving does not silently drop them.
 */
export const selectableUsers = (
  users: FundCollectionUser[],
  currentGroupId?: string | null,
): FundCollectionUser[] =>
  users.filter((user) =>
    user.fundGroupId ? user.fundGroupId === currentGroupId : !isSuperAdmin(user),
  )

/** Whether anyone besides Super Admins exists */
export const hasNonSuperAdminUsers = (users: FundCollectionUser[]): boolean =>
  users.some((user) => !isSuperAdmin(user))

export const NO_USERS_FOR_FUND_GROUP = 'At least one user is required to create a fund group.'

export const NO_SELECTABLE_USERS = 'All users already belong to a fund group.'
