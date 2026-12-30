import type {
  Committee,
  CommitteeFormData,
  CommitteeUser,
} from '@/modules/committee/types/committee.types'
import { AdministrativeRoles, CommitteeRoles } from '@/shared/constants/committeeRoles.enum'
import { isSuperAdminAccount } from '@/shared/utils/roleBadge'
import { formatDateForAPI, parseDDMMYYYY } from '@/shared/utils/dateUtils'
import isEqual from 'lodash/isEqual'

export const getInitialCommitteeData = (): CommitteeFormData => ({
  startDate: null,
  endDate: null,
  isActive: false,
  coreMembers: [],
  executiveMembers: [],
  selectedCoreMembers: {},
  selectedExecutiveMember: [],
})

export const formatRoleName = (name: string): string =>
  name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()

/** Core roles every committee must fill; shown on the form from the start and cannot be removed */
export const MANDATORY_CORE_ROLES: readonly string[] = [
  CommitteeRoles.President,
  CommitteeRoles.Secretary,
  CommitteeRoles.Treasurer,
]

const normalizeRoleName = (name: string): string => name.replace(/\s+/g, '').toLowerCase()

/** IDs of the mandatory core roles, in President, Secretary, Treasurer order */
export function getMandatoryRoleIds(roles: { label: string; value: string }[]): string[] {
  return MANDATORY_CORE_ROLES.map(
    (name) => roles.find((r) => normalizeRoleName(r.label) === normalizeRoleName(name))?.value,
  ).filter((id): id is string => !!id)
}

/** Names of the roles needed to create a committee that do not exist, in display order */
export function getMissingRequiredRoleNames(roles: { label: string }[]): string[] {
  const existing = new Set(roles.map((r) => normalizeRoleName(r.label)))
  return MANDATORY_CORE_ROLES.filter((name) => !existing.has(normalizeRoleName(name)))
}

/** Puts any missing mandatory role first; returns the same array when nothing is missing */
export function withMandatoryRoles(selected: string[], mandatory: string[]): string[] {
  if (mandatory.every((id) => selected.includes(id))) return selected
  return [...mandatory, ...selected.filter((id) => !mandatory.includes(id))]
}

export const deriveCommitteeYear = (start: Date | null, end: Date | null): string =>
  start && end ? `${start.getFullYear()}-${end.getFullYear()}` : ''

const EXCLUDED_COMMITTEE_ROLES = [
  AdministrativeRoles.AdminHR,
  AdministrativeRoles.Director,
  AdministrativeRoles.DeliveryManager,
].map(normalizeRoleName)

/** Role names of a user; the API may send `roles` or `role`, as name strings or role objects */
const userRoleNames = (user: CommitteeUser): string[] => {
  const raw: unknown = user.roles ?? (user as { role?: unknown }).role
  const list = Array.isArray(raw) ? raw : raw == null ? [] : [raw]
  return list
    .map((r: unknown) =>
      typeof r === 'string' ? r : ((r as { role?: string; roleName?: string } | null)?.role ?? ''),
    )
    .filter(Boolean)
}

/**
 * Users who can sit on a committee: everyone except Super Admins, Admin HR, Directors and Delivery
 * Managers. Both the minimum-members check and the member pickers use it.
 */
export function filterAllowedCommitteeUsers(
  allUsers: CommitteeUser[],
): { label: string; value: string }[] {
  const filteredUsers = allUsers.filter(
    (u) =>
      !isSuperAdminAccount(u.id, userRoleNames(u)) &&
      !userRoleNames(u).some((name) => EXCLUDED_COMMITTEE_ROLES.includes(normalizeRoleName(name))),
  )

  return filteredUsers
    .filter((u): u is CommitteeUser & { name: string; id: string } => !!u.name && !!u.id)
    .map((u) => ({ label: u.name, value: u.id }))
}

export function extractMemberNames(members: string | CommitteeUser[] | undefined | null): string[] {
  if (!members) return []
  if (typeof members === 'string') {
    return members.split(',').map((s) => s.trim())
  } else if (Array.isArray(members)) {
    return members.map((m) => m.userName?.trim() || m.name?.trim() || '')
  }
  return []
}

export function hasCommitteeChanged(
  committee: Committee | null | undefined,
  originalCommittee: Committee | null,
  current: {
    startDate: Date | null
    endDate: Date | null
    isActive: boolean
    selectedCoreMembers: Record<string, string>
    selectedExecutiveMember: string[]
  },
  userOptions: { label: string; value: string }[],
): boolean {
  if (!committee || !originalCommittee) return true

  const originalData = {
    year: deriveCommitteeYear(
      parseDDMMYYYY(originalCommittee.startDate),
      parseDDMMYYYY(originalCommittee.endDate),
    ),
    startDate: originalCommittee.startDate,
    endDate: originalCommittee.endDate,
    isActive: originalCommittee.isActive,
    coreMembers: extractMemberNames(originalCommittee.coreMembers),
    executiveMembers: extractMemberNames(originalCommittee.executiveMembers),
  }

  const currentData = {
    year: deriveCommitteeYear(current.startDate, current.endDate),
    startDate: current.startDate ? formatDateForAPI(current.startDate) : null,
    endDate: current.endDate ? formatDateForAPI(current.endDate) : null,
    isActive: current.isActive,
    coreMembers: Object.entries(current.selectedCoreMembers).map(([, userId]) => {
      const user = userOptions.find((u) => u.value === userId)
      return user?.label ?? ''
    }),
    executiveMembers: current.selectedExecutiveMember.map(
      (id) => userOptions.find((u) => u.value === id)?.label ?? '',
    ),
  }
  originalData.coreMembers.sort()
  currentData.coreMembers.sort()
  originalData.executiveMembers.sort()
  currentData.executiveMembers.sort()

  return !isEqual(originalData, currentData)
}
