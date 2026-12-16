import { parseDDMMYYYY } from '@/shared/utils/dateUtils'
import type { Committee, CommitteeUser } from '@/modules/committee/types/committee.types'

const yearOf = (c: Committee): number => Number(c.year) || 0
const startOf = (c: Committee): number =>
  c.startDate ? parseDDMMYYYY(c.startDate)?.getTime() || 0 : 0

/** Latest committee first: year descending, then start date descending. */
export const sortCommittees = (list: Committee[]): Committee[] =>
  [...list].sort((a, b) => yearOf(b) - yearOf(a) || startOf(b) - startOf(a))

export const memberName = (m: CommitteeUser): string => m.userName ?? m.name ?? ''

/** Splits PascalCase role names from the API, e.g. "AssistantTreasurer" -> "Assistant Treasurer". */
const humanizeRole = (role: string): string => role.replace(/([a-z])([A-Z])/g, '$1 $2').trim()

/** Designation of a member from the API `role` (or legacy `roles[]`), or an empty string when none is recorded. */
export const memberDesignation = (m: CommitteeUser): string => {
  const roles = m.role ? [m.role] : (m.roles ?? []).map((r) => r.role)
  return roles.filter(Boolean).map(humanizeRole).join(', ')
}

/** Case-insensitive match on committee year or any core/executive member name. */
export const filterCommittees = (list: Committee[], term: string): Committee[] => {
  const q = term.trim().toLowerCase()
  if (!q) return list
  return list.filter(
    (c) =>
      String(c.year).toLowerCase().includes(q) ||
      [...(c.coreMembers ?? []), ...(c.executiveMembers ?? [])].some((m) =>
        memberName(m).toLowerCase().includes(q),
      ),
  )
}
