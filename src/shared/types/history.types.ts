export type EntityType =
  | 'user'
  | 'team'
  | 'role'
  | 'committee'
  | 'eventType'
  | 'event'
  | 'module'
  | 'requestType'
  | 'voluntaryContribution'
  | 'fundGroup'

export interface HistoryEntry {
  id: number | string
  action: string
  /** Ready-made headline, e.g. "Approved at Stage 2 · HR Review"; replaces the action label */
  title?: string
  user: string
  field?: string
  oldValue?: string
  newValue?: string
  description?: string
  source?: string
  /** Extra context shown after the performer, e.g. the approval stage the action happened at */
  meta?: string
  /** Field changes from the audit API; when present the drawer renders previous/current pairs */
  changes?: HistoryFieldChange[]
  date: string
}

/** Record summary shown at the top of the history drawer */
export interface HistorySubject {
  kind:
    | 'user'
    | 'role'
    | 'committee'
    | 'module'
    | 'eventType'
    | 'event'
    | 'requestType'
    | 'voluntaryContribution'
    | 'fundGroup'
  name: string
  meta?: string[]
  description?: string
  /** Active/inactive status, shown for roles and committees */
  status?: boolean
  /** Assigned role names, shown as badges for users; an empty list shows "No role assigned" */
  roles?: string[]
}

export interface HistoryFieldChange {
  field: string
  oldValue: string | null
  newValue: string | null
}

export interface HistoryRecord {
  id: string
  entityId: string
  action: string
  performedBy: string
  performedAt: string
  changes?: Record<string, { old: unknown; new: unknown }>
}

export interface FieldChangeDto {
  fieldName: string
  /** Usually a string, but the API may send booleans, numbers, arrays or objects */
  previousValue: unknown
  currentValue: unknown
}

// Shared shape of UserHistoryDto (#485475) and RoleHistoryDto (#485476)
export interface ActivityHistoryDto {
  id: string
  module: string
  feature: string
  entityType: string
  entityId: string
  actionType: string
  description: string
  performedByUserId: string
  performedByUserName: string
  createdAt: string
  actionSource: string
  fieldChanges: FieldChangeDto[]
}
