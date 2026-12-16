import sortBy from 'lodash/sortBy'
import isEqual from 'lodash/isEqual'
import { formatDateForAPI } from '@/shared/utils/dateUtils'
import type { OptionItem, User } from '@/modules/roles/types/user.types'
import type { RowData } from '@/shared/types/baseTable.model'
import { isSuperAdminRole } from '@/shared/utils/roleBadge'

export const getRoleIdsForComparison = (user: User | null): string[] => {
  if (!user || !user.roles || !Array.isArray(user.roles)) return []
  return sortBy(
    user.roles.map((r: unknown) =>
      typeof r === 'string'
        ? r
        : (r as { roleId?: string; id?: string })?.roleId ||
          (r as { roleId?: string; id?: string })?.id ||
          '',
    ),
  )
}

export const normalizeDOB = (dob: unknown): string | null => {
  if (!dob) return null
  let dateObj: Date | null = null
  if (dob instanceof Date) {
    dateObj = dob
  } else if (typeof dob === 'string') {
    if (dob.includes('T')) {
      dateObj = new Date(dob)
    } else if (dob.includes('-')) {
      const parts = dob.split('-').map(Number)
      dateObj =
        dob.startsWith(`${parts[0]}-`) && parts[0] > 31
          ? new Date(parts[0], parts[1] - 1, parts[2])
          : new Date(parts[2], parts[1] - 1, parts[0])
    }
  }
  return dateObj && !isNaN(dateObj.getTime()) ? formatDateForAPI(dateObj) : null
}

export const hasUserChanges = (
  originalUser: User | null,
  newData: RowData,
  originalTeamName: string | null,
  newRoleIds: string[],
  currentStatus: boolean,
): boolean => {
  const originalRoleIds = getRoleIdsForComparison(originalUser)
  const originalData = {
    name: originalUser?.name,
    employeeId: originalUser?.employeeId,
    dob: normalizeDOB(originalUser?.dob),
    email: originalUser?.email,
    designation: originalUser?.designation ?? '',
    team: originalTeamName,
    roles: originalRoleIds,
    status: originalUser?.isActive,
  }
  const updatedData = {
    name: newData.name,
    employeeId: newData.employeeId,
    dob: normalizeDOB(newData.dob),
    email: newData.email,
    designation: newData.designation ?? '',
    team: newData.team,
    roles: newRoleIds,
    status: currentStatus,
  }
  return !isEqual(originalData, updatedData)
}

export const buildUserPayload = (
  editableUser: User,
  newData: RowData,
  newRoleIds: string[],
  teamId?: string | null,
): User => {
  return {
    ...editableUser,
    ...newData,
    teamId: teamId ?? editableUser.teamId,
    roles: newRoleIds,
    roleId: undefined,
    isActive: editableUser.isActive,
  }
}

/** Role ids of a user in their original order, accepting either id strings or role objects. */
export const extractRoleIds = (user: User): string[] =>
  Array.isArray(user.roles)
    ? user.roles
        .map((r: unknown) =>
          typeof r === 'string'
            ? r
            : (r as { roleId?: string; id?: string }).roleId ||
              (r as { roleId?: string; id?: string }).id ||
              '',
        )
        .filter((id): id is string => Boolean(id))
    : []

/** Display names of a user's roles, accepting either name strings or role objects. */
export const userRoleNames = (user: User): string[] =>
  (user.roles ?? []).map((r) => (typeof r === 'string' ? r : r.role)).filter(Boolean)

/** Super Admin accounts cannot be edited by anyone from the Users tab. */
export const isSuperAdminUser = (user: User): boolean => userRoleNames(user).some(isSuperAdminRole)

/** Badges for a user's assigned roles, resolving role ids to option labels where needed. */
export const getAssignedRoleBadges = (
  user: User,
  roleOptions: OptionItem[],
): { key: string; label: string }[] => {
  const roleValues = (value: unknown): unknown[] =>
    Array.isArray(value) ? value : value == null ? [] : [value]
  const assignedRoles = roleValues(user.roles)
  const values = assignedRoles.length ? assignedRoles : roleValues(user.role)

  return values.flatMap((value, index) => {
    if (typeof value === 'string') {
      const option = roleOptions.find(
        (role) => role.value === value || role.label.toLowerCase() === value.toLowerCase(),
      )
      return [{ key: value || `role-${index}`, label: option?.label ?? value }]
    }
    if (!value || typeof value !== 'object') return []

    const role = value as { role?: unknown; roleName?: unknown; roleId?: unknown; id?: unknown }
    const roleId = role.roleId ?? role.id
    const option = roleOptions.find((item) => item.value === String(roleId ?? ''))
    const label =
      (typeof role.role === 'string' && role.role.trim()) ||
      (typeof role.roleName === 'string' && role.roleName.trim()) ||
      option?.label

    return label ? [{ key: String(roleId ?? label ?? index), label }] : []
  })
}

/** Copy of a user shaped for the edit form, with the team resolved to its option value. */
export const toEditableUser = (user: User, teams: OptionItem[]): User => ({
  ...user,
  team:
    teams.find((team) => team.value === user.teamId)?.value ??
    teams.find((team) => team.label === user.team)?.value ??
    '',
  teamId: user.teamId ?? undefined,
  roleId: user.roleId ?? undefined,
  roles: extractRoleIds(user),
  isActive: user.isActive ?? true,
})
