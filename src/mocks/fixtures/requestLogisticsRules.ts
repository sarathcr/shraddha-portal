import type { CreateRequestApiPayload } from '@/modules/request-management/types/request.api.types'

/** Event logistics rules the backend applies on request creation (#486341). */
const FIELDS = ['venue', 'startDate', 'endDate', 'startTime', 'endTime'] as const
const MAX_VENUE_LENGTH = 250

export function findLogisticsError(payload: CreateRequestApiPayload): string | null {
  const missing = FIELDS.filter((field) => !payload[field]?.trim())
  if (missing.length) return `Missing event logistics fields: ${missing.join(', ')}.`
  if (payload.venue!.trim().length > MAX_VENUE_LENGTH) {
    return `Venue must not exceed ${MAX_VENUE_LENGTH} characters.`
  }
  // `YYYY-MM-DD` and `HH:mm:ss` order correctly as text
  if (payload.endDate! < payload.startDate!) return 'End date must be on or after the start date.'
  if (payload.endDate === payload.startDate && payload.endTime! <= payload.startTime!) {
    return 'End time must be after the start time.'
  }
  return null
}

export const pickLogistics = (payload: CreateRequestApiPayload) => ({
  venue: payload.venue!.trim(),
  startDate: payload.startDate,
  endDate: payload.endDate,
  startTime: payload.startTime,
  endTime: payload.endTime,
})
