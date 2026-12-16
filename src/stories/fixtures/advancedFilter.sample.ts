// Sample Advanced Filter configuration and in-memory dataset for stories and tests.
// This change adds no HTTP contract, so no src/mocks/fixtures/*.fixture.ts is needed.
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'

export interface SampleMember {
  id: string
  name: string
  status: 'active' | 'inactive'
  roles: string[]
  type: 'employee' | 'contractor'
  joinedOn: Date
  lastActive: Date
}

export const STATUS_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
]

export const ROLE_OPTIONS = [
  { label: 'Admin', value: 'admin' },
  { label: 'Manager', value: 'manager' },
  { label: 'Editor', value: 'editor' },
  { label: 'Viewer', value: 'viewer' },
  { label: 'Auditor', value: 'auditor' },
]

export const TYPE_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Employee', value: 'employee' },
  { label: 'Contractor', value: 'contractor' },
]

const today = new Date()
today.setHours(0, 0, 0, 0)

/** One field of each type, a `defaultValue` and a `colSpan: 2` field */
export const sampleFilterFields: FilterFieldConfig[] = [
  { key: 'name', type: 'text', label: 'Name', placeholder: 'Search by name' },
  { key: 'status', type: 'select', label: 'Status', options: STATUS_OPTIONS },
  {
    key: 'roles',
    type: 'multiselect',
    label: 'Roles',
    options: ROLE_OPTIONS,
    filterable: true,
  },
  { key: 'type', type: 'select', label: 'Type', options: TYPE_OPTIONS, defaultValue: 'all' },
  { key: 'lastActive', type: 'date', label: 'Active since', maxDate: today },
  { key: 'joinedOn', type: 'daterange', label: 'Joined between', maxDate: today, colSpan: 2 },
]

const FIRST = ['Asha', 'Rahul', 'Meera', 'Vikram', 'Divya']
const LAST = ['Nair', 'Menon', 'Rao', 'Pillai', 'Iyer']

/** 25 deterministic rows, dated relative to 1 Nov 2026 */
export const sampleMembers: SampleMember[] = Array.from({ length: 25 }, (_, i) => {
  const roleCount = (i % 3) + 1
  return {
    id: String(i + 1),
    name: `${FIRST[i % 5]} ${LAST[Math.floor(i / 5)]}`,
    status: i % 4 === 3 ? 'inactive' : 'active',
    roles: ROLE_OPTIONS.slice(i % 5, (i % 5) + roleCount).map((r) => r.value),
    type: i % 3 === 2 ? 'contractor' : 'employee',
    joinedOn: new Date(2026, i % 11, (i % 27) + 1),
    lastActive: new Date(2026, 10, (i % 23) + 1),
  }
})

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/** Filters the sample rows in memory, the way a host page's service would on the server */
export function filterSampleMembers(rows: SampleMember[], values: FilterValues): SampleMember[] {
  const { name, status, roles, type, lastActive, joinedOn } = values
  return rows.filter((row) => {
    if (typeof name === 'string' && !row.name.toLowerCase().includes(name.toLowerCase()))
      return false
    if (status && row.status !== status) return false
    if (Array.isArray(roles) && roles.length && !roles.some((r) => row.roles.includes(r as string)))
      return false
    if (type && type !== 'all' && row.type !== type) return false
    if (lastActive instanceof Date && dayStart(row.lastActive) < dayStart(lastActive)) return false
    if (Array.isArray(joinedOn)) {
      const [start, end] = joinedOn as [Date | null, Date | null]
      const joined = dayStart(row.joinedOn)
      if (start && joined < dayStart(start)) return false
      if (end && joined > dayStart(end)) return false
    }
    return true
  })
}

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/**
 * Recommended mapping from emitted values to query parameters: dates become ISO
 * calendar days, ranges split into `<key>From`/`<key>To`, and `null` entries are dropped.
 */
export function toQueryParams(values: FilterValues): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {}
  for (const [key, value] of Object.entries(values)) {
    if (value === null) continue
    if (value instanceof Date) params[key] = isoDay(value)
    else if (Array.isArray(value) && (value[0] instanceof Date || value[1] instanceof Date)) {
      const [from, to] = value as [Date | null, Date | null]
      if (from) params[`${key}From`] = isoDay(from)
      if (to) params[`${key}To`] = isoDay(to)
    } else if (Array.isArray(value)) params[key] = value.map(String)
    else params[key] = String(value)
  }
  return params
}
