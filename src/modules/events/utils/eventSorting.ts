import type { Event } from '@/modules/events/types/event.types'

export type EventSortField = 'name' | 'startDateTime' | 'endDateTime' | 'eventTypeName' | 'venue'
export type EventSortDirection = 'asc' | 'desc'

const toDate = (value: string | undefined): Date | null => {
  if (!value) return null
  const iso = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0]
  if (iso) {
    const date = new Date(`${iso}T00:00:00`)
    return Number.isNaN(date.getTime()) ? null : date
  }
  const parts = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(value)
  if (!parts) return null
  return new Date(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1]))
}

const toCombinedDateTime = (dateValue: string | undefined, timeValue?: string): Date | null => {
  const date = toDate(dateValue)
  if (!date) return null
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(timeValue?.trim() ?? '')
  if (match) date.setHours(Number(match[1]), Number(match[2]), match[3] ? Number(match[3]) : 0, 0)
  return date
}

export const sortEvents = (
  events: Event[],
  field: EventSortField,
  direction: EventSortDirection,
): Event[] => {
  const factor = direction === 'asc' ? 1 : -1
  return [...events].sort((left, right) => {
    let comparison = 0
    if (field === 'name') {
      comparison = left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
    } else if (field === 'eventTypeName') {
      const leftType = left.eventTypeName || left.eventTypeId || ''
      const rightType = right.eventTypeName || right.eventTypeId || ''
      comparison = leftType.localeCompare(rightType, undefined, { sensitivity: 'base' })
    } else if (field === 'venue') {
      const leftVenue = left.venue?.trim() || 'Venue not specified'
      const rightVenue = right.venue?.trim() || 'Venue not specified'
      comparison = leftVenue.localeCompare(rightVenue, undefined, { sensitivity: 'base' })
    } else if (field === 'startDateTime') {
      const leftStart = toCombinedDateTime(left.startDate, left.startTime)?.getTime() ?? 0
      const rightStart = toCombinedDateTime(right.startDate, right.startTime)?.getTime() ?? 0
      comparison = leftStart - rightStart
    } else {
      const leftEnd = left.endDate
        ? (toCombinedDateTime(left.endDate, left.endTime)?.getTime() ?? null)
        : null
      const rightEnd = right.endDate
        ? (toCombinedDateTime(right.endDate, right.endTime)?.getTime() ?? null)
        : null
      if (leftEnd === null && rightEnd === null) comparison = 0
      else if (leftEnd === null) comparison = 1
      else if (rightEnd === null) comparison = -1
      else comparison = leftEnd - rightEnd
    }
    return comparison * factor
  })
}
