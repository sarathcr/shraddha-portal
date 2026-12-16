/* eslint-disable max-lines, max-lines-per-function */
import { committeeApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type { CommitteeList } from '@/modules/events/types/event.types'
import type { Event, EventFormPayload, EventGalleryImage } from '@/modules/events/types/event.types'
import axios, { AxiosError, type AxiosResponse } from 'axios'

const tryEndpointFallback = async <T>(
  candidates: string[],
  request: (path: string) => Promise<AxiosResponse<T>>,
): Promise<AxiosResponse<T>> => {
  let lastError: unknown

  for (const path of candidates) {
    try {
      return await request(path)
    } catch (error) {
      lastError = error
      const is404 = axios.isAxiosError(error) && error.response?.status === 404
      if (!is404) throw error
    }
  }

  throw lastError ?? new Error('Request failed')
}

const EVENT_PAGINATION_PATH = '/event/pagination'

const EVENT_ACTIVITY_PATH = '/event/activity'

const EVENT_DETAIL_PATH = (id: string) => `/event/${encodeURIComponent(id)}`

const EVENT_UPDATE_PATH = (id: string) => `/event/activity/${encodeURIComponent(id)}`

const COMMITTEE_LIST_PATHS = [
  '/CommitteeList',
  'CommitteeList',
  '/committeeList',
  'committeeList',
  '/committee-list',
  'committee-list',
]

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
      if (nestedValue !== undefined && nestedValue !== null && String(nestedValue).trim()) {
        return String(nestedValue).trim()
      }
    }
    if (value !== undefined && value !== null && String(value).trim()) return String(value).trim()
  }
  return ''
}

const normalizeEventStatus = (value: unknown): Event['status'] => {
  const numericStatuses: Record<string, Event['status']> = {
    '0': 'Pending',
    '1': 'Scheduled',
    '2': 'Postponed',
    '3': 'Cancelled',
    '4': 'Ongoing',
    '5': 'Completed',
  }
  const raw = String(value ?? '').trim()
  if (/^\d+$/.test(raw)) return numericStatuses[raw] ?? 'Pending'
  const normalized = raw.toLowerCase()
  const statuses: Record<string, Event['status']> = {
    pending: 'Pending',
    scheduled: 'Scheduled',
    postponed: 'Postponed',
    cancelled: 'Cancelled',
    ongoing: 'Ongoing',
    completed: 'Completed',
  }
  return statuses[normalized] ?? 'Pending'
}

const timeFromDateValue = (dateValue: string, explicitTime: string): string => {
  if (explicitTime) return explicitTime
  const match = /T(\d{2}):(\d{2})/.exec(dateValue)
  return match ? `${match[1]}:${match[2]}` : ''
}

export const normalizeEventRecord = (input: unknown): Event => {
  const record = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const startDate = stringValue(record, 'startDate', 'StartDate')
  const endDate = stringValue(record, 'endDate', 'EndDate')
  const explicitStartTime = stringValue(record, 'startTime', 'StartTime')
  const explicitEndTime = stringValue(record, 'endTime', 'EndTime')
  return {
    id: stringValue(record, 'id', 'Id', 'eventId', 'EventId'),
    name: stringValue(record, 'name', 'Name', 'eventName', 'EventName'),
    description: stringValue(record, 'description', 'Description'),
    committeeId: stringValue(record, 'committeeId', 'CommitteeId'),
    eventTypeId: stringValue(record, 'eventTypeId', 'EventTypeId'),
    eventTypeName: stringValue(record, 'eventTypeName', 'EventTypeName', 'eventType', 'EventType'),
    requestId: associatedRequestId(record),
    startTime: timeFromDateValue(startDate, explicitStartTime),
    endTime: timeFromDateValue(endDate, explicitEndTime),
    venue: stringValue(record, 'venue', 'Venue'),
    imageUrl: resolveEventImageUrl(record),
    startDate,
    endDate,
    status: normalizeEventStatus(record.status ?? record.Status),
    committeeName: stringValue(
      record,
      'committeeName',
      'CommitteeName',
      'committeeNameText',
      'committee',
    ),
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
  if (associated) {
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
  return findAssociatedRequestValue(record, 'id')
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
  return findAssociatedRequestValue(record, 'name')
}

const findAssociatedRequestValue = (value: unknown, kind: 'id' | 'name', depth = 0): string => {
  if (depth > 4 || value === null || value === undefined) return ''
  if (typeof value === 'string') return kind === 'name' ? value.trim() : ''
  if (typeof value !== 'object') return ''

  const record = value as Record<string, unknown>
  if (kind === 'id') {
    for (const key of [
      'id',
      'Id',
      'requestId',
      'RequestId',
      'associatedRequestId',
      'AssociatedRequestId',
      'approvedRequestId',
      'ApprovedRequestId',
    ]) {
      const result = record[key]
      if (result !== undefined && result !== null && String(result).trim())
        return String(result).trim()
    }
  } else {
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
      'description',
      'Description',
    ]) {
      const result = record[key]
      if (typeof result === 'string' && result.trim()) return result.trim()
    }
  }

  for (const [key, nested] of Object.entries(record)) {
    if (!/(request|associated|approved)/i.test(key) && typeof nested !== 'object') continue
    const result = findAssociatedRequestValue(nested, kind, depth + 1)
    if (result) return result
  }
  return ''
}

const resolveEventImageUrl = (record: Record<string, unknown>): string => {
  const direct = stringValue(
    record,
    'imageUrl',
    'ImageUrl',
    'bannerImageUrl',
    'BannerImageUrl',
    'eventImageUrl',
    'EventImageUrl',
    'identityImageUrl',
    'IdentityImageUrl',
  )
  if (direct) return direct

  for (const key of [
    'image',
    'Image',
    'bannerImage',
    'BannerImage',
    'eventImage',
    'EventImage',
    'identityImage',
    'IdentityImage',
  ]) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (value && typeof value === 'object') {
      const nested = value as Record<string, unknown>
      const nestedUrl = stringValue(
        nested,
        'url',
        'Url',
        'imageUrl',
        'ImageUrl',
        'path',
        'Path',
        'value',
        'Value',
      )
      if (nestedUrl) return nestedUrl
    }
  }

  return ''
}

export const getEventById = async (id: string): Promise<ApiResponse<Event>> => {
  try {
    const response = await tryEndpointFallback<ApiResponse<Event>>(
      [EVENT_DETAIL_PATH(id)],
      async (path) => committeeApi.get<ApiResponse<Event>>(path),
    )

    const payload: unknown = response.data
    if (!payload || typeof payload !== 'object') {
      return {
        data: null,
        message: 'Event not found.',
        succeeded: false,
        errors: null,
        pageNumber: 1,
        pageSize: 0,
        totalPages: 0,
        totalRecords: 0,
      }
    }

    const record = payload as Record<string, unknown>
    const nestedData = record.data
    const source = nestedData && typeof nestedData === 'object' ? nestedData : record

    const normalized = normalizeEventRecord(source)
    if (!normalized.id && !normalized.name) {
      return {
        ...(record as unknown as ApiResponse<Event>),
        data: null,
        succeeded: false,
        message: stringValue(record, 'message', 'Message') || 'Event not found.',
      }
    }

    return {
      ...(record as unknown as ApiResponse<Event>),
      succeeded: true,
      message: stringValue(record, 'message', 'Message') || 'Event fetched successfully.',
      data: normalized,
    }
  } catch (err: unknown) {
    console.error('Failed to fetch event by id', err)
    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ message?: string }>
      return {
        data: null,
        message: axiosErr.response?.data?.message ?? axiosErr.message,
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
}

export const getEvents = async (
  pageNumber: number,
  pageSize: number,
  filterMap: Record<string, string> = {},
): Promise<ApiResponse<Event[]>> => {
  try {
    const response = await tryEndpointFallback<ApiResponse<Event[]>>(
      [EVENT_PAGINATION_PATH],
      async (path) =>
        committeeApi.post<ApiResponse<Event[]>>(path, {
          pagination: {
            pageNumber,
            pageSize,
          },
          filterMap,
        }),
    )

    const apiResponse = response.data
    return {
      ...apiResponse,
      data: (apiResponse.data ?? []).map((item) => normalizeEventRecord(item)),
    }
  } catch (err: unknown) {
    let message = 'Failed to fetch events'
    const errors: string[] | null = null

    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ message?: string }>
      message = axiosErr.response?.data?.message ?? err.message
    }

    console.error('Failed to fetch events:', err)

    return {
      data: [],
      message,
      succeeded: false,
      errors,
      pageNumber: 1,
      pageSize: 0,
      totalPages: 0,
      totalRecords: 0,
    }
  }
}

export const getCommitteeList = async (): Promise<CommitteeList[]> => {
  try {
    const resp = await tryEndpointFallback<Array<CommitteeList & Record<string, unknown>>>(
      COMMITTEE_LIST_PATHS,
      async (path) => committeeApi.post<Array<CommitteeList & Record<string, unknown>>>(path),
    )
    return (resp.data ?? [])
      .map((committeeRecord) => {
        const committee = committeeRecord as CommitteeList & Record<string, unknown>
        const rawActive =
          committee.isActive ?? committee.isactive ?? committee.status ?? committee.IsActive
        const isActive =
          rawActive === true ||
          rawActive === 1 ||
          rawActive === '1' ||
          String(rawActive).toLowerCase() === 'true' ||
          String(rawActive).toLowerCase() === 'active'
        const id = committee.id ?? committee.committeeId ?? committee.CommitteeId
        const name =
          committee.name ?? committee.committeeName ?? committee.CommitteeName ?? committee.year

        const year = committee.year ?? committee.Year
        return {
          id: String(id ?? ''),
          name: String(name ?? 'Committee'),
          ...(year != null && String(year).trim() && { year: String(year).trim() }),
          isActive,
        }
      })
      .filter((committee) => Boolean(committee.id))
  } catch (err: unknown) {
    console.error('Failed to fetch committees', err)
    if (axios.isAxiosError(err)) {
      throw new Error(err.response?.data?.message ?? err.message)
    }
    throw new Error('Failed to fetch committees')
  }
}

export const createEvent = async (
  payload: EventFormPayload,
): Promise<ApiResponse<EventFormPayload>> => {
  try {
    const resp = await tryEndpointFallback<ApiResponse<EventFormPayload>>(
      [EVENT_ACTIVITY_PATH],
      async (path) => committeeApi.post<ApiResponse<EventFormPayload>>(path, payload),
    )
    return resp.data
  } catch (err: unknown) {
    console.error('Failed to create event', err)
    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ message?: string }>
      throw new Error(axiosErr.response?.data?.message ?? axiosErr.message)
    }
    throw new Error('Failed to create event')
  }
}

export const updateEvent = async (
  id: string,
  payload: EventFormPayload,
): Promise<ApiResponse<EventFormPayload>> => {
  try {
    const resp = await tryEndpointFallback<ApiResponse<EventFormPayload>>(
      [EVENT_UPDATE_PATH(id)],
      async (path) => committeeApi.put<ApiResponse<EventFormPayload>>(path, payload),
    )
    return resp.data
  } catch (err: unknown) {
    console.error('Failed to update event', err)
    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ message?: string }>
      throw new Error(axiosErr.response?.data?.message ?? axiosErr.message)
    }
    throw new Error('Failed to update event')
  }
}

export const deleteEvent = async (id: string): Promise<ApiResponse<{ id: string }>> => {
  try {
    const resp = await tryEndpointFallback<ApiResponse<{ id: string }>>(
      [EVENT_DETAIL_PATH(id)],
      async (path) => committeeApi.delete<ApiResponse<{ id: string }>>(path),
    )
    return resp.data
  } catch (err: unknown) {
    console.error('Failed to delete event', err)
    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ message?: string }>
      throw new Error(axiosErr.response?.data?.message ?? axiosErr.message)
    }
    throw new Error('Failed to delete event')
  }
}

export const getEventGallery = async (
  eventId: string,
): Promise<ApiResponse<EventGalleryImage[]>> => {
  const response = await committeeApi.get<ApiResponse<EventGalleryImage[]>>(
    `/Event/${encodeURIComponent(eventId)}/gallery`,
  )
  return response.data
}

export const uploadEventGallery = async (
  eventId: string,
  files: File[],
): Promise<ApiResponse<EventGalleryImage[]>> => {
  const form = new FormData()
  files.forEach((file) => form.append('files', file, file.name))
  const response = await committeeApi.post<ApiResponse<EventGalleryImage[]>>(
    `/Event/${encodeURIComponent(eventId)}/gallery`,
    form,
  )
  return response.data
}

export const deleteEventGalleryImages = async (
  eventId: string,
  imageIds: Array<string | number>,
): Promise<ApiResponse<EventGalleryImage[]>> => {
  const integerImageIds = imageIds
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id >= 0)
  if (!integerImageIds.length) {
    throw new Error('No valid gallery image IDs are available for deletion.')
  }
  const response = await committeeApi.delete<ApiResponse<EventGalleryImage[]>>(
    `/Event/${encodeURIComponent(eventId)}/gallery`,
    { data: { imageIds: integerImageIds } },
  )
  return response.data
}
