import type { HistoryEntry, HistoryFieldChange } from '@/shared/types/history.types'
import { formatDate } from '@/shared/utils/dateUtils'
import { formatModuleName, formatPermissionLabel } from '@/shared/utils/permissionLabels'

export interface HistoryValueItem {
  kind: 'value'
  label: string
  value: string
  imageSrc?: string
  isImage?: boolean
}

export interface HistoryChangeItem {
  kind: 'change'
  label: string
  before: string
  after: string
  /** Set for IsActive so the drawer can render status badges */
  status?: { before: boolean | null; after: boolean | null }
  beforeImageSrc?: string
  afterImageSrc?: string
  isImage?: boolean
}

export interface HistoryListItem {
  kind: 'list'
  label: string
  added: string[]
  removed: string[]
}

export interface HistoryPermissionModule {
  module: string
  added: string[]
  removed: string[]
  granted: string[]
}

export interface HistoryPermissionsItem {
  kind: 'permissions'
  label: string
  modules: HistoryPermissionModule[]
}

export type FormattedHistoryChange =
  | HistoryValueItem
  | HistoryChangeItem
  | HistoryListItem
  | HistoryPermissionsItem

const ACTION_LABELS: Record<string, string> = {
  Created: 'Created',
  Updated: 'Updated',
  StatusChanged: 'Status changed',
  Deleted: 'Deleted',
  // Approval workflow actions
  Submitted: 'Submitted',
  Approved: 'Approved',
  ConcernRaised: 'Concern raised',
  ConcernResolved: 'Concern resolved',
  Cancelled: 'Cancelled',
  ApprovalRevoked: 'Approval revoked',
  CancellationRequested: 'Cancellation requested',
  CancellationApproved: 'Cancellation approved',
  CancellationRejected: 'Cancellation rejected',
}

const FIELD_LABELS: Record<string, string> = {
  IsActive: 'Status',
  RoleName: 'Role name',
  EmployeeId: 'Employee ID',
  Dob: 'Date of birth',
  TeamId: 'Team',
  Team: 'Team',
  Roles: 'Roles',
  Permissions: 'Permissions',
  Year: 'Year',
  StartDate: 'Start date',
  EndDate: 'End date',
  CoreMembers: 'Core members',
  ExecutiveMembers: 'Executive members',
  Code: 'Code',
  RequiresEventLogistics: 'Event type',
  DisplayOrder: 'Display order',
}

const SOURCE_LABELS: Record<string, string> = {
  CSV: 'CSV import',
  Manual: 'Manual',
}

const LIST_FIELDS = new Set(['Roles', 'CoreMembers', 'ExecutiveMembers'])
const MAX_HEADLINE_FIELDS = 3
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/
// Module names may be keys (RolesAndAccess) or display names (Roles And Access)
const PERMISSION_ENTRY = /^([^:;[\]]+): \[(.*)\]$/

const splitPascalCase = (value: string): string[] =>
  value.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+/g) ?? [value]

const toSentenceCase = (value: string): string =>
  splitPascalCase(value)
    .map((word, i) => (i === 0 || /^[A-Z]{2,}$/.test(word) ? word : word.toLowerCase()))
    .join(' ')

const lowerFirst = (label: string): string =>
  /^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label

const joinWithAnd = (items: string[]): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

const isEmpty = (value: string | null | undefined): value is null | undefined | '' =>
  value === null || value === undefined || value.trim() === ''

export const formatActionLabel = (action: string): string =>
  ACTION_LABELS[action] ?? toSentenceCase(action)

export const formatFieldLabel = (fieldName: string): string =>
  FIELD_LABELS[fieldName] ?? toSentenceCase(fieldName)

export const formatSourceLabel = (source: string): string => SOURCE_LABELS[source] ?? source

export const formatFieldValue = (fieldName: string, value: string | null | undefined): string => {
  if (isEmpty(value)) return 'None'
  const normalized = value.trim().toLowerCase()
  if (normalized === 'true' || normalized === 'false') {
    const on = normalized === 'true'
    if (fieldName === 'IsActive') return on ? 'Active' : 'Inactive'
    if (fieldName === 'RequiresEventLogistics') return on ? 'Scheduled' : 'General'
    return on ? 'Yes' : 'No'
  }
  if (ISO_DATE.test(value.trim())) return formatDate(value.trim())
  return value
}

const parseList = (value: string | null): string[] =>
  isEmpty(value)
    ? []
    : value
        .split(/,(?![^(]*\))/)
        .map((item) => item.trim())
        .filter(Boolean)

/** Parses "Module: [A, B]; Other: [C]"; returns null when the value is not in that form */
export const parsePermissions = (value: string | null): Map<string, string[]> | null => {
  const modules = new Map<string, string[]>()
  if (isEmpty(value)) return modules
  for (const part of value.split(';')) {
    const match = PERMISSION_ENTRY.exec(part.trim())
    if (!match) return null
    modules.set(match[1]!.trim(), parseList(match[2]!))
  }
  return modules
}

const diff = (previous: string[], current: string[]): { added: string[]; removed: string[] } => ({
  added: current.filter((item) => !previous.includes(item)),
  removed: previous.filter((item) => !current.includes(item)),
})

const toStatus = (value: string | null): boolean | null =>
  isEmpty(value) ? null : value.trim().toLowerCase() === 'true'

const describeChange = (change: HistoryFieldChange): HistoryChangeItem => {
  const imageChange = isImageField(change.field)
  return {
    kind: 'change',
    label: formatFieldLabel(change.field),
    before: imageChange
      ? formatHistoryImageName(change.oldValue)
      : formatFieldValue(change.field, change.oldValue),
    after: imageChange
      ? formatHistoryImageName(change.newValue)
      : formatFieldValue(change.field, change.newValue),
    ...(imageChange ? { isImage: true } : {}),
    ...(change.field === 'IsActive' && {
      status: { before: toStatus(change.oldValue), after: toStatus(change.newValue) },
    }),
  }
}

const describeListChange = (change: HistoryFieldChange): HistoryListItem | null => {
  const { added, removed } = diff(parseList(change.oldValue), parseList(change.newValue))
  if (!added.length && !removed.length) return null
  return { kind: 'list', label: formatFieldLabel(change.field), added, removed }
}

const describePermissionsChange = (change: HistoryFieldChange): HistoryPermissionsItem | null => {
  const previous = parsePermissions(change.oldValue)
  const current = parsePermissions(change.newValue)
  if (!previous || !current) return null
  const modules: HistoryPermissionModule[] = []
  for (const module of new Set([...previous.keys(), ...current.keys()])) {
    const { added, removed } = diff(previous.get(module) ?? [], current.get(module) ?? [])
    if (added.length || removed.length)
      modules.push({
        module: formatModuleName(module),
        added: added.map(formatPermissionLabel),
        removed: removed.map(formatPermissionLabel),
        granted: [],
      })
  }
  return modules.length
    ? { kind: 'permissions', label: formatFieldLabel(change.field), modules }
    : null
}

/** Describes a single value, as shown on Created and Deleted events */
const describeValue = (fieldName: string, value: string): FormattedHistoryChange => {
  const label = formatFieldLabel(fieldName)
  if (fieldName === 'Permissions') {
    const modules = parsePermissions(value)
    if (modules?.size)
      return {
        kind: 'permissions',
        label,
        modules: [...modules].map(([module, granted]) => ({
          module: formatModuleName(module),
          added: [],
          removed: [],
          granted: granted.map(formatPermissionLabel),
        })),
      }
  }
  return {
    kind: 'value',
    label,
    value: isImageField(fieldName)
      ? formatHistoryImageName(value)
      : formatFieldValue(fieldName, value),
    ...(isImageField(fieldName) ? { isImage: true } : {}),
  }
}

const describeUpdate = (change: HistoryFieldChange): FormattedHistoryChange =>
  (LIST_FIELDS.has(change.field)
    ? describeListChange(change)
    : change.field === 'Permissions'
      ? describePermissionsChange(change)
      : null) ?? describeChange(change)

export const formatHistoryChanges = (entry: HistoryEntry): FormattedHistoryChange[] => {
  const changes = entry.changes ?? []
  if (entry.action === 'Created')
    return changes
      .filter((c) => !isEmpty(c.newValue))
      .map((c) => describeValue(c.field, c.newValue as string))
  if (entry.action === 'Deleted')
    return changes
      .filter((c) => !isEmpty(c.oldValue))
      .map((c) => describeValue(c.field, c.oldValue as string))
  return changes.map(describeUpdate)
}

export const formatHistoryHeadline = (entry: HistoryEntry): string => {
  if (entry.title) return entry.title
  const changes = entry.changes ?? []
  switch (entry.action) {
    case 'Created':
      return entry.source === 'CSV' ? 'Created via CSV import' : 'Created'
    case 'Updated': {
      if (!changes.length) return 'Updated'
      if (changes.length > MAX_HEADLINE_FIELDS) return `Updated ${changes.length} fields`
      const labels = [...new Set(changes.map((c) => lowerFirst(formatFieldLabel(c.field))))]
      return `Updated ${joinWithAnd(labels)}`
    }
    case 'StatusChanged': {
      const status = changes.find((c) => c.field === 'IsActive')
      return status && !isEmpty(status.newValue)
        ? `Status changed to ${formatFieldValue('IsActive', status.newValue)}`
        : 'Status changed'
    }
    default:
      return formatActionLabel(entry.action)
  }
}

export const formatHistoryPerformer = (entry: HistoryEntry): string => `by ${entry.user}`

export const statusLabel = (active: boolean | null | undefined): string => {
  if (active === null) return 'None'
  return active ? 'Active' : 'Inactive'
}

const isImageField = (fieldName: string): boolean =>
  /(?:image|photo|picture|gallery|avatar|banner)/i.test(fieldName)

export const formatHistoryImageName = (value: string | null | undefined): string => {
  if (isEmpty(value)) return 'None'
  const trimmed = value.trim()
  if (/^data:image\//i.test(trimmed)) return 'Image attachment'
  try {
    const parsed = new URL(trimmed, 'https://shraddha.local')
    const segment = parsed.pathname.split('/').filter(Boolean).at(-1)
    if (segment) return decodeURIComponent(segment)
  } catch {
    // Keep plain filename values below.
  }
  return trimmed.split(/[\\/]/).filter(Boolean).at(-1) ?? trimmed
}
