export const NORMAL_USER_ROLE_ID = 19
const NORMAL_USER_NAME = 'normal user'

interface RoleLike {
  id?: number
  roleName?: string | null
}

const isNormalUser = ({ id }: RoleLike, name: string): boolean =>
  id === NORMAL_USER_ROLE_ID || name.toLowerCase() === NORMAL_USER_NAME

/**
 * The role label shown after a history entry's performer: trimmed, de-duplicated (case-insensitive,
 * first wins), in API order. `Normal User` is dropped when other roles exist, kept when it is the
 * only one. `undefined` means no label, and no `•` separator, should render.
 */
export function getRoleLabel(roles: RoleLike[] | null | undefined): string | undefined {
  const seen = new Set<string>()
  const distinct: { name: string; normal: boolean }[] = []
  for (const role of roles ?? []) {
    const name = (role.roleName ?? '').trim()
    if (!name || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    distinct.push({ name, normal: isNormalUser(role, name) })
  }
  const shown = distinct.length > 1 ? distinct.filter((r) => !r.normal) : distinct
  return shown.length ? shown.map((r) => r.name).join(', ') : undefined
}
