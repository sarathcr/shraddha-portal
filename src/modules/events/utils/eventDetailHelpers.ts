import type { Event } from '@/modules/events/types/event.types'

export const extractApprovedRequestCollection = (payload: unknown): Record<string, unknown>[] => {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[]
  if (!payload || typeof payload !== 'object') return []

  const record = payload as Record<string, unknown>
  for (const key of ['data', 'items', 'approvedRequests', 'requests', 'result']) {
    const value = record[key]
    if (Array.isArray(value)) return value as Record<string, unknown>[]
    if (value && typeof value === 'object') {
      const nested = value as Record<string, unknown>
      for (const nestedKey of ['items', 'data', 'approvedRequests', 'requests']) {
        if (Array.isArray(nested[nestedKey])) return nested[nestedKey] as Record<string, unknown>[]
      }
    }
  }
  return []
}

export const approvedRequestId = (record: Record<string, unknown>): string => {
  const direct =
    record.id ??
    record.Id ??
    record.requestId ??
    record.RequestId ??
    record.associatedRequestId ??
    record.AssociatedRequestId ??
    record.approvedRequestId ??
    record.ApprovedRequestId
  if (direct !== undefined && direct !== null && String(direct).trim()) return String(direct)

  for (const key of [
    'associatedRequest',
    'AssociatedRequest',
    'approvedRequest',
    'ApprovedRequest',
  ]) {
    const nested = record[key]
    if (nested && typeof nested === 'object') {
      const nestedRecord = nested as Record<string, unknown>
      const nestedId =
        nestedRecord.id ??
        nestedRecord.Id ??
        nestedRecord.requestId ??
        nestedRecord.RequestId ??
        nestedRecord.associatedRequestId ??
        nestedRecord.AssociatedRequestId ??
        nestedRecord.approvedRequestId ??
        nestedRecord.ApprovedRequestId
      if (nestedId !== undefined && nestedId !== null && String(nestedId).trim()) {
        return String(nestedId)
      }
    }
  }
  return ''
}

export const approvedRequestName = (record: Record<string, unknown>): string => {
  for (const key of [
    'title',
    'Title',
    'requestTitle',
    'RequestTitle',
    'associatedRequestTitle',
    'AssociatedRequestTitle',
    'name',
    'Name',
    'subject',
    'Subject',
  ]) {
    const value = record[key]
    if (value !== undefined && value !== null && String(value).trim()) return String(value).trim()
  }
  for (const key of [
    'associatedRequest',
    'AssociatedRequest',
    'approvedRequest',
    'ApprovedRequest',
  ]) {
    const nested = record[key]
    if (nested && typeof nested === 'object') {
      const name = approvedRequestName(nested as Record<string, unknown>)
      if (name) return name
    }
  }
  return ''
}

export const associatedRequestVisible = (event: Event | null): boolean => {
  const value = String(event?.requestId ?? '')
    .trim()
    .toLowerCase()
  return Boolean(value && value !== 'null' && value !== 'undefined')
}
