import type { BadgeTone } from '@/shared/components/AppBadge.vue'

export const NORMAL_USER_ROLE = 'Normal User'
const ADMIN_ROLES = new Set(['Admin', 'AdminHR'])

/** Compares role names the way the APIs vary them: "Normal User", "NormalUser", "normal user" */
const roleKey = (role: string): string => role.replace(/\s+/g, '').toLowerCase()
const NORMAL_USER_KEY = roleKey(NORMAL_USER_ROLE)

export const isNormalUserRole = (role: string): boolean => roleKey(role) === NORMAL_USER_KEY

/**
 * True for a user with no role besides Normal User. Others may hold Normal User next to their main
 * role, and a role entry may list several roles, comma-separated.
 */
export const isOnlyNormalUser = (roles: string[]): boolean =>
  roles.flatMap((role) => role.split(',')).every((role) => !role.trim() || isNormalUserRole(role))

export const SUPER_ADMIN_ROLE = 'Super Admin'
const SUPER_ADMIN_KEY = roleKey(SUPER_ADMIN_ROLE)

export const isSuperAdminRole = (role: string): boolean => roleKey(role) === SUPER_ADMIN_KEY

/** The seeded Super Admin account. Some APIs return it without a role, so only the id tells */
const SUPER_ADMIN_USER_ID = '1'

export const isSuperAdminAccount = (id: string | number | undefined, roles: string[]): boolean =>
  String(id) === SUPER_ADMIN_USER_ID || roles.some(isSuperAdminRole)

/** Admin, AdminHR and Super Admin hold the admin-level role. */
export const isAdminRole = (role: string): boolean =>
  ADMIN_ROLES.has(role) || isSuperAdminRole(role)

/** Badge colour for a role name: admins in brand, the default role muted, the rest highlighted. */
export const roleBadgeTone = (role: string): BadgeTone => {
  if (ADMIN_ROLES.has(role)) return 'brand'
  return isNormalUserRole(role) ? 'neutral' : 'warning'
}

/**
 * The roles to show for a user, used by the users table, header, account menu, profile and
 * history so they always agree. Drops blanks and duplicates and keeps every assigned role,
 * Normal User included; Normal User goes last so the user's main role is shown first.
 */
export const displayRoles = <T>(roles: T[], nameOf: (role: T) => string): T[] => {
  const seen = new Set<string>()
  const unique = roles.filter((role) => {
    const key = roleKey(nameOf(role) ?? '')
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
  return [
    ...unique.filter((role) => !isNormalUserRole(nameOf(role))),
    ...unique.filter((role) => isNormalUserRole(nameOf(role))),
  ]
}
