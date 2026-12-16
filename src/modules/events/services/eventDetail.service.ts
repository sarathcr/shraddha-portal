import axios, { AxiosError } from 'axios'
import { committeeApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type { Event } from '@/modules/events/types/event.types'

/* eslint-disable max-lines-per-function */

const stringValue = (record: Record<string, unknown>, ...keys: string[]): string => {
  for (const key of keys) {
    const value = record[key]
    if (value && typeof value === 'object') {
      const nested = value as Record<string, unknown>
      const nestedValue =
        nested.name ??
        nested.Name ??
        nested.eventTypeName ??
        nested.EventTypeName ??
        nested.committeeName ??
        nested.CommitteeName ??
        nested.id ??
        nested.Id
      if (nestedValue !== undefined && nestedValue !== null && String(nestedValue).trim())
        return String(nestedValue).trim()
    }
    if (value !== undefined && value !== null && String(value).trim()) return String(value).trim()
  }
  return ''
}

const normalizeStatus = (value: unknown): Event['status'] => {
  const numeric: Record<string, Event['status']> = {
    '0': 'Pending',
    '1': 'Scheduled',
    '2': 'Postponed',
    '3': 'Cancelled',
    '4': 'Ongoing',
    '5': 'Completed',
  }
  const raw = String(value ?? '').trim()
  if (/^\d+$/.test(raw)) return numeric[raw] ?? 'Pending'
  const statuses: Record<string, Event['status']> = {
    pending: 'Pending',
    scheduled: 'Scheduled',
    postponed: 'Postponed',
    cancelled: 'Cancelled',
    ongoing: 'Ongoing',
    completed: 'Completed',
  }
  return statuses[raw.toLowerCase()] ?? 'Pending'
}

export const normalizeEventRecord = (input: unknown): Event => {
  const record = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const startDate = stringValue(record, 'startDate', 'StartDate')
  const endDate = stringValue(record, 'endDate', 'EndDate')
  const explicitStartTime = stringValue(record, 'startTime', 'StartTime')
  const explicitEndTime = stringValue(record, 'endTime', 'EndTime')
  const timeFromDate = (dateValue: string, timeValue: string): string => {
    if (timeValue) return timeValue
    const match = /T(\d{2}):(\d{2})/.exec(dateValue)
    return match ? `${match[1]}:${match[2]}` : ''
  }
  return {
    id: stringValue(record, 'id', 'Id', 'eventId', 'EventId'),
    name: stringValue(record, 'name', 'Name', 'eventName', 'EventName'),
    description: stringValue(record, 'description', 'Description'),
    committeeId: stringValue(record, 'committeeId', 'CommitteeId'),
    eventTypeId: stringValue(record, 'eventTypeId', 'EventTypeId'),
    eventTypeName: stringValue(record, 'eventTypeName', 'EventTypeName', 'eventType', 'EventType'),
    requestId: associatedRequestId(record),
    startTime: timeFromDate(startDate, explicitStartTime),
    endTime: timeFromDate(endDate, explicitEndTime),
    venue: stringValue(record, 'venue', 'Venue'),
    imageUrl: stringValue(record, 'imageUrl', 'ImageUrl'),
    startDate,
    endDate,
    status: normalizeStatus(record.status ?? record.Status),
    committeeName: stringValue(record, 'committeeName', 'CommitteeName', 'committee'),
    requestName: associatedRequestName(record),
  }
}

const nestedRecord = (
  record: Record<string, unknown>,
  ...keys: string[]
): Record<string, unknown> | null => {
  for (const key of keys) {
    const value = record[key]
    if (value && typeof value === 'object') return value as Record<string, unknown>
  }
  return null
}

const associatedRequestId = (record: Record<string, unknown>): string => {
  const direct = stringValue(
    record,
    'requestId',
    'RequestId',
    'associatedRequestId',
    'AssociatedRequestId',
    'approvedRequestId',
    'ApprovedRequestId',
  )
  if (direct) return direct
  const associated = nestedRecord(
    record,
    'associatedRequest',
    'AssociatedRequest',
    'approvedRequest',
    'ApprovedRequest',
    'request',
    'Request',
  )
  if (associated)
    return stringValue(
      associated,
      'id',
      'Id',
      'requestId',
      'RequestId',
      'associatedRequestId',
      'AssociatedRequestId',
      'approvedRequestId',
      'ApprovedRequestId',
    )
  for (const key of [
    'associatedRequest',
    'AssociatedRequest',
    'approvedRequest',
    'ApprovedRequest',
    'request',
    'Request',
  ]) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

const associatedRequestName = (record: Record<string, unknown>): string => {
  const direct = stringValue(
    record,
    'requestName',
    'RequestName',
    'requestTitle',
    'RequestTitle',
    'associatedRequestName',
    'AssociatedRequestName',
    'associatedRequestTitle',
    'AssociatedRequestTitle',
  )
  if (direct) return direct
  const associated = nestedRecord(
    record,
    'associatedRequest',
    'AssociatedRequest',
    'approvedRequest',
    'ApprovedRequest',
    'request',
    'Request',
  )
  if (associated) {
    const name = stringValue(
      associated,
      'title',
      'Title',
      'requestTitle',
      'RequestTitle',
      'name',
      'Name',
      'subject',
      'Subject',
    )
    if (name) return name
  }
  for (const key of [
    'associatedRequest',
    'AssociatedRequest',
    'approvedRequest',
    'ApprovedRequest',
    'request',
    'Request',
  ]) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

const detailPaths = (id: string): string[] => {
  const encoded = encodeURIComponent(id)
  return [`/event/${encoded}`]
}

export const getEventById = async (id: string): Promise<ApiResponse<Event>> => {
  let lastError: unknown
  for (const path of detailPaths(id)) {
    try {
      const response = await committeeApi.get<ApiResponse<Event>>(path)
      const payload = response.data as unknown
      if (!payload || typeof payload !== 'object')
        return {
          data: null,
          succeeded: false,
          message: 'Event not found.',
          errors: null,
          pageNumber: 1,
          pageSize: 0,
          totalPages: 0,
          totalRecords: 0,
        }
      const record = payload as Record<string, unknown>
      const source = record.data && typeof record.data === 'object' ? record.data : record
      const normalized = normalizeEventRecord(source)
      if (!normalized.id && !normalized.name)
        return {
          data: null,
          succeeded: false,
          message: stringValue(record, 'message', 'Message') || 'Event not found.',
          errors: null,
          pageNumber: 1,
          pageSize: 0,
          totalPages: 0,
          totalRecords: 0,
        }
      return {
        ...record,
        succeeded: true,
        message: stringValue(record, 'message', 'Message') || 'Event fetched successfully.',
        data: normalized,
      } as ApiResponse<Event>
    } catch (error) {
      lastError = error
      if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error
    }
  }
  if (axios.isAxiosError(lastError)) {
    const error = lastError as AxiosError<{ message?: string }>
    return {
      data: null,
      message: error.response?.data?.message ?? error.message,
      succeeded: false,
      errors: null,
      pageNumber: 1,
      pageSize: 0,
      totalPages: 0,
      totalRecords: 0,
    }
  }
  return {
    data: null,
    message: 'Failed to fetch event details',
    succeeded: false,
    errors: null,
    pageNumber: 1,
    pageSize: 0,
    totalPages: 0,
    totalRecords: 0,
  }
}
