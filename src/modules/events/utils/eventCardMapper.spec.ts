import { describe, expect, it } from 'vitest'
import type { Event } from '@/modules/events/types/event.types'
import { toEventCard } from './eventCardMapper'

const event: Event = {
  id: 'event-1',
  name: 'Annual Gathering',
  description: '<p>Community <strong>event</strong></p>',
  committeeId: 'committee-1',
  eventTypeId: 'type-1',
  eventTypeName: 'Community',
  startDate: '15/08/2026',
  startTime: '09:30',
  endDate: '16/08/2026',
  endTime: '11:00',
  venue: 'Shraddha Hall',
  status: 'Scheduled',
}

describe('toEventCard', () => {
  it('maps title, status, date-time and Venue metadata without description', () => {
    const card = toEventCard(event)
    expect(card.title).toBe('Annual Gathering')
    expect(card.description).toBeUndefined()
    expect(card.emptyDescription).toBeUndefined()
    expect(card.status).toEqual({ label: 'Scheduled', tone: 'brand' })
    expect(card.meta).toEqual([
      expect.objectContaining({ key: 'startDateTime', value: 'Aug 15, 2026, 09:30 AM' }),
      expect.objectContaining({ key: 'endDateTime', value: 'Aug 16, 2026, 11:00 AM' }),
      expect.objectContaining({ key: 'venue', value: 'Shraddha Hall' }),
    ])
  })

  it('uses a dash for missing end date-time', () => {
    const card = toEventCard({ ...event, endDate: '', endTime: undefined })
    expect(card.description).toBeUndefined()
    expect(card.meta?.find((item) => item.key === 'endDateTime')?.value).toBe('—')
  })
})
