import type { ApiResponse } from '@/shared/types'
import type { ActivityHistoryDto, EntityType, HistoryEntry } from '@/shared/types/history.types'
import { api, committeeApi, approvalApi, financeApi } from '@/shared/constants'
import type { AxiosInstance } from 'axios'

const isPrimitive = (value: unknown): value is string | number | boolean =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'

interface ModulePermissionDto {
  moduleName: string
  permissions: unknown[]
}

/** Matches the role permission shape the audit API sends: { moduleId, moduleName, permissions } */
const isModulePermission = (value: unknown): value is ModulePermissionDto =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ModulePermissionDto).moduleName === 'string' &&
  Array.isArray((value as ModulePermissionDto).permissions)

/**
 * Converts a raw field value from the audit API into the string form the history
 * formatters expect. Lists become "A, B" and permission maps become "Module: [A, B]; Other: [C]".
 */
export const toHistoryValue = (value: unknown): string | null => {
  if (value === null || value === undefined) return null
  if (isPrimitive(value)) return String(value)
  if (Array.isArray(value)) {
    if (value.every(isModulePermission))
      return value
        .map((item) => `${item.moduleName}: [${item.permissions.map(String).join(', ')}]`)
        .join('; ')
    const items = value.map(toHistoryValue).filter((item): item is string => item !== null)
    return items.join(value.every(isPrimitive) ? ', ' : '; ')
  }
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) =>
        Array.isArray(item)
          ? `${key}: [${toHistoryValue(item)}]`
          : `${key}: ${toHistoryValue(item) ?? ''}`,
      )
      .join('; ')
  }
  return null
}

const toHistoryEntry = (dto: ActivityHistoryDto): HistoryEntry => ({
  id: dto.id,
  action: dto.actionType,
  user: dto.performedByUserName,
  description: dto.description,
  source: dto.actionSource,
  changes: (dto.fieldChanges ?? []).map((c) => ({
    field: c.fieldName,
    oldValue: toHistoryValue(c.previousValue),
    newValue: toHistoryValue(c.currentValue),
  })),
  date: dto.createdAt,
})

const fetchHistory = async (url: string, client: AxiosInstance = api): Promise<HistoryEntry[]> => {
  const response = await client.get<ApiResponse<ActivityHistoryDto[]>>(url)
  if (!response.data.succeeded) {
    throw new Error(response.data.message || 'Failed to load history.')
  }
  return (response.data.data ?? []).map(toHistoryEntry)
}

export const getUserHistory = (userId: string | number): Promise<HistoryEntry[]> =>
  fetchHistory(`/users/${encodeURIComponent(String(userId))}/history`)

export const getRoleHistory = (roleId: string | number): Promise<HistoryEntry[]> =>
  fetchHistory(`/Roles/${encodeURIComponent(String(roleId))}/history`)

const byDateDesc = (a: HistoryEntry, b: HistoryEntry): number =>
  new Date(b.date).getTime() - new Date(a.date).getTime()

export const getCommitteeHistory = async (committeeId: string | number): Promise<HistoryEntry[]> =>
  (await fetchHistory(`/${encodeURIComponent(String(committeeId))}/history`, committeeApi)).sort(
    byDateDesc,
  )

// Request type history is exposed through the Approval service.
export const getRequestTypeHistory = async (id: string | number): Promise<HistoryEntry[]> =>
  (
    await fetchHistory(`/request-types/${encodeURIComponent(String(id))}/history`, approvalApi)
  ).sort(byDateDesc)

// Served by the Finance API through the configured Finance client.
export const getVoluntaryContributionHistory = async (
  id: string | number,
): Promise<HistoryEntry[]> =>
  (await fetchHistory(`/voluntary/${encodeURIComponent(String(id))}/history`, financeApi)).sort(
    byDateDesc,
  )

// Served by the Finance API through the configured Finance client.
export const getFundGroupHistory = async (id: string | number): Promise<HistoryEntry[]> =>
  (await fetchHistory(`/${encodeURIComponent(String(id))}/history`, financeApi)).sort(byDateDesc)

export const getModuleHistory = (moduleId?: string | number): Promise<HistoryEntry[]> =>
  moduleId !== undefined && moduleId !== ''
    ? fetchHistory(`/modules/${encodeURIComponent(String(moduleId))}/history`)
    : fetchHistory('/modules/history')

export const getEventHistory = (eventId: string | number): Promise<HistoryEntry[]> =>
  fetchHistory(`/Event/${encodeURIComponent(String(eventId))}/history`, committeeApi).then(
    (entries) => entries.sort(byDateDesc),
  )

export const getEventTypeHistory = (eventTypeId: string | number): Promise<HistoryEntry[]> =>
  fetchHistory(`/EventType/${encodeURIComponent(String(eventTypeId))}/history`, committeeApi)

// Fake Data (can be replaced later with API calls)
const teamHistory: HistoryEntry[] = [
  {
    id: 1,
    action: 'created',
    user: 'Alex',
    date: '05/10/2025',
  },
  {
    id: 2,
    action: 'updated',
    user: 'Maria',
    field: 'Team Name',
    oldValue: 'Backend',
    newValue: 'Frontend',
    date: '20/10/2025',
  },
]

export async function getHistoryByEntity(
  entity: EntityType,
  id?: string | number,
): Promise<HistoryEntry[]> {
  // User, role, committee and request type history are served by the API; other entities still use fake data.
  switch (entity) {
    case 'user':
      return id === undefined ? [] : getUserHistory(id)
    case 'team':
      return Promise.resolve(teamHistory)
    case 'role':
      return id === undefined ? [] : getRoleHistory(id)
    case 'committee':
      return id === undefined ? [] : getCommitteeHistory(id)
    case 'requestType':
      return id === undefined ? [] : getRequestTypeHistory(id)
    case 'event':
      return id === undefined ? [] : getEventHistory(id)
    case 'eventType':
      return id === undefined ? [] : getEventTypeHistory(id)
    case 'module':
      return getModuleHistory(id)
    case 'voluntaryContribution':
      return id === undefined ? [] : getVoluntaryContributionHistory(id)
    case 'fundGroup':
      return id === undefined ? [] : getFundGroupHistory(id)
    default:
      return Promise.resolve([])
  }
}
