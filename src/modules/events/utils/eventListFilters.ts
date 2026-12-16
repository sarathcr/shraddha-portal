import type { Event } from '@/modules/events/types/event.types'
import type {
  FilterFieldConfig,
  FilterValue,
  FilterValues,
} from '@/shared/types/advancedFilter.types'

export const ADVANCED_EVENT_FILTER_FIELDS: FilterFieldConfig[] = [
  { key: 'name', type: 'text', label: 'Name', colSpan: 2 },
  { key: 'startDateTime', type: 'datetime', label: 'Start Date & Time', colSpan: 1 },
  { key: 'endDateTime', type: 'datetime', label: 'End Date & Time', colSpan: 1 },
  { key: 'venue', type: 'text', label: 'Venue', colSpan: 1 },
  {
    key: 'eventTypeName',
    type: 'select',
    label: 'Event Type',
    filterable: true,
    colSpan: 1,
  },
]

const toDate = (value: unknown): Date | null => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value !== 'string' || !value) return null
  const iso = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0]
  if (iso) {
    const date = new Date(`${iso}T00:00:00`)
    return Number.isNaN(date.getTime()) ? null : date
  }
  const match = /^([012][0-9])\/(0[1-9]|1[0-2])|([01]?\d)[/-]([0-3]?\d)[/-](\d{4})$/.exec(value)
  if (!match) return null
  const parts = /^([0-3]\d)[/-]([01]\d)[/-](\d{4})$/.exec(value)
  if (!parts) return null
  return new Date(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1]))
}

const toCombinedDateTime = (dateValue: unknown, timeValue?: unknown): Date | null => {
  const date = toDate(dateValue)
  if (!date) return null
  const time = typeof timeValue === 'string' ? timeValue.trim() : ''
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(time)
  if (match) date.setHours(Number(match[1]), Number(match[2]), match[3] ? Number(match[3]) : 0, 0)
  return date
}

export const matchesAdvancedEventFilters = (event: Event, values: FilterValues): boolean => {
  const name = values.name
  if (
    typeof name === 'string' &&
    name.trim() &&
    !event.name.toLowerCase().includes(name.trim().toLowerCase())
  ) {
    return false
  }

  if (values.startDateTime instanceof Date) {
    const eventStart = toCombinedDateTime(event.startDate, event.startTime)
    if (eventStart && eventStart < values.startDateTime) return false
  }

  if (values.endDateTime instanceof Date && event.endDate) {
    const eventEnd = toCombinedDateTime(event.endDate, event.endTime)
    if (eventEnd && eventEnd > values.endDateTime) return false
  }

  const venue = values.venue
  if (
    typeof venue === 'string' &&
    venue.trim() &&
    !event.venue?.toLowerCase().includes(venue.trim().toLowerCase())
  ) {
    return false
  }

  const eventTypeName = values.eventTypeName
  if (typeof eventTypeName === 'string' && eventTypeName.trim()) {
    const selectedEventType = eventTypeName.trim().toLowerCase()
    const resolvedEventType = (event.eventTypeName || '').trim().toLowerCase()
    const eventTypeId = (event.eventTypeId || '').trim().toLowerCase()
    if (resolvedEventType !== selectedEventType && eventTypeId !== selectedEventType) return false
  }

  return true
}

const formatDateTimeFilterValue = (value: FilterValue): string =>
  value instanceof Date && !Number.isNaN(value.getTime())
    ? value.toISOString()
    : typeof value === 'string'
      ? value
      : ''

export const buildAdvancedEventServerFilters = (values: FilterValues): Record<string, string> => {
  const filters: Record<string, string> = {}
  if (typeof values.name === 'string' && values.name.trim()) filters.name = values.name.trim()
  if (values.startDateTime) {
    const startValue = formatDateTimeFilterValue(values.startDateTime)
    if (startValue) filters.startDateTime = startValue
  }
  if (values.endDateTime) {
    const endValue = formatDateTimeFilterValue(values.endDateTime)
    if (endValue) filters.endDateTime = endValue
  }
  if (typeof values.venue === 'string' && values.venue.trim()) {
    filters.venue = values.venue.trim()
  }
  if (typeof values.eventTypeName === 'string' && values.eventTypeName.trim()) {
    filters.eventTypeName = values.eventTypeName.trim()
  }
  return filters
}
