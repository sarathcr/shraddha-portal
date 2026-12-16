import { committeeApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types/index'
import type { EventType } from '@/modules/events/types/eventType.model'
import axios, { type AxiosResponse } from 'axios'

export const sanitizeEventTypeForApi = (
  eventType: Partial<EventType> | null | undefined,
): Pick<EventType, 'eventTypeName' | 'description' | 'isCustom'> => {
  const base = eventType ?? {}

  return {
    eventTypeName: String(base.eventTypeName ?? base.name ?? '').trim(),
    description: String(base.description ?? '').trim(),
    isCustom: Boolean(base.isCustom),
  }
}

interface EventTypeApiErrorPayload {
  message?: unknown
  detail?: unknown
  errorValue?: unknown
  title?: unknown
  data?: unknown
  error?: unknown
  errors?: unknown
}

const getNestedPayload = (value: unknown): EventTypeApiErrorPayload | undefined =>
  typeof value === 'object' && value !== null ? (value as EventTypeApiErrorPayload) : undefined

const getEventTypeErrorMessage = (data: EventTypeApiErrorPayload): string | null => {
  const nestedData = getNestedPayload(data.data)
  const nestedError = getNestedPayload(data.error)
  const candidates = [
    data.errorValue,
    nestedData?.errorValue,
    nestedError?.errorValue,
    data.detail,
    data.message,
    nestedData?.detail,
    nestedData?.message,
    nestedError?.detail,
    nestedError?.message,
  ]

  return (
    candidates
      .find(
        (candidate): candidate is string =>
          typeof candidate === 'string' && candidate.trim().length > 0,
      )
      ?.trim() ?? null
  )
}

const getEventTypeValidationMessage = (errors: unknown): string | null => {
  if (Array.isArray(errors)) {
    return (
      errors
        .find((candidate): candidate is string =>
          typeof candidate === 'string' ? candidate.trim().length > 0 : false,
        )
        ?.trim() ?? null
    )
  }

  if (typeof errors !== 'object' || errors === null) return null

  return (
    Object.values(errors)
      .flat()
      .find((candidate): candidate is string =>
        typeof candidate === 'string' ? candidate.trim().length > 0 : false,
      )
      ?.trim() ?? null
  )
}

export const normalizeEventTypeApiError = (error: unknown, fallback: string): string => {
  if (!axios.isAxiosError(error)) {
    if (error instanceof Error && error.message.trim()) return error.message.trim()
    return fallback
  }

  const responseData = error.response?.data
  const data =
    typeof responseData === 'object' && responseData !== null
      ? (responseData as EventTypeApiErrorPayload)
      : {}

  return getEventTypeErrorMessage(data) ?? getEventTypeValidationMessage(data.errors) ?? fallback
}

export const getEventTypes = async (
  pageNumber = 1,
  pageSize = 10,
  multiSortedColumns: { active: string | undefined; direction: string }[] = [],
  filterMap: Record<string, string> = {},
): Promise<ApiResponse<EventType[]>> => {
  const response = await committeeApi.post<ApiResponse<EventType[]>>('/EventType/pagination', {
    pagination: { pageNumber, pageSize },
    multiSortedColumns,
    filterMap,
  })

  const data = (response.data.data ?? []).map((item) => {
    const raw = item as unknown as Record<string, unknown>
    const name = String(raw.name ?? raw.Name ?? raw.eventTypeName ?? raw.EventTypeName ?? '').trim()
    const id = String(raw.id ?? raw.Id ?? raw.eventTypeId ?? raw.EventTypeId ?? '')
    const isCustom = raw.isCustom ?? raw.IsCustom
    return {
      ...item,
      id,
      name,
      eventTypeName: name,
      isCustom: isCustom === true || isCustom === 'true',
    }
  })

  return { ...response.data, data }
}

export const createEventType = (
  newEventType: EventType,
): Promise<AxiosResponse<ApiResponse<EventType>>> =>
  committeeApi.post<ApiResponse<EventType>>('/EventType', sanitizeEventTypeForApi(newEventType))

export const editEventType = async (
  id: string,
  updatedEventType: EventType,
): Promise<EventType> => {
  const { data } = await committeeApi.put<ApiResponse<EventType>>(
    `/EventType/${encodeURIComponent(id)}`,
    sanitizeEventTypeForApi(updatedEventType),
  )
  if (!data.data) throw new Error(data.message || 'Failed to update event type.')
  const name = String(data.data.name ?? data.data.eventTypeName ?? '').trim()
  return { ...data.data, name, eventTypeName: name, isCustom: Boolean(data.data.isCustom) }
}

export const handleDeleteEventType = async (
  id: string,
): Promise<{ success: boolean; message: string }> => {
  const { data } = await committeeApi.delete<ApiResponse<null>>(
    `/EventType/${encodeURIComponent(id)}`,
  )

  return {
    success: data?.succeeded ?? data?.success ?? true,
    message: data?.message || 'Event type deleted successfully.',
  }
}
