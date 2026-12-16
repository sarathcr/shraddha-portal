import type { AppCardModel, AppCardStatus } from '@/shared/components'
import type { Event } from '@/modules/events/types/event.types'
import { formatEventDateTime } from '@/shared/utils/dateUtils'

const combinedDateTime = (dateValue: string | undefined, timeValue: string | undefined): string =>
  dateValue ? formatEventDateTime(dateValue, timeValue) : '—'

const eventStatus = (status: Event['status']): AppCardStatus => {
  if (status === 'Cancelled') return { label: status, tone: 'danger' }
  if (status === 'Completed' || status === 'Ongoing') return { label: status, tone: 'success' }
  if (status === 'Scheduled') return { label: status, tone: 'brand' }
  return { label: status, tone: 'warning' }
}

export const toEventCard = (event: Event): AppCardModel => ({
  title: event.name,
  subtitle: event.eventTypeName?.trim() || event.eventTypeId || '—',
  avatar: false,
  status: eventStatus(event.status),
  meta: [
    {
      key: 'startDateTime',
      icon: 'pi pi-calendar',
      label: 'Start Date & Time',
      value: combinedDateTime(event.startDate, event.startTime),
    },
    {
      key: 'endDateTime',
      icon: 'pi pi-calendar',
      label: 'End Date & Time',
      value: combinedDateTime(event.endDate, event.endTime),
    },
    {
      key: 'venue',
      icon: 'pi pi-map-marker',
      label: 'Venue',
      value: event.venue?.trim() || 'Venue not specified',
      breakBefore: true,
    },
  ],
})
