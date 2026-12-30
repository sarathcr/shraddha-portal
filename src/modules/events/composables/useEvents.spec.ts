import { describe, expect, it } from 'vitest'
import type { Event } from '../types/event.types'
import { matchesAdvancedFilters, useEvents } from './useEvents'
import { sortEvents } from '../utils/eventSorting'

const event: Event = {
  id: 'event-1',
  name: 'Annual Gathering',
  description: '',
  committeeId: 'committee-1',
  eventTypeId: 'type-1',
  venue: '',
  startDate: '15/08/2026',
  endDate: '16/08/2026',
  startTime: '09:30',
  endTime: '11:00',
  status: 'Scheduled',
}

describe('event advanced filters', () => {
  it('matches and clears a Name filter', () => {
    expect(matchesAdvancedFilters(event, { name: 'Annual' })).toBe(true)
    expect(matchesAdvancedFilters(event, { name: 'Workshop' })).toBe(false)
    expect(matchesAdvancedFilters(event, { name: '' })).toBe(true)
  })

  it('matches combined Start Date & Time values', () => {
    expect(matchesAdvancedFilters(event, { startDateTime: new Date(2026, 7, 15, 9, 0) })).toBe(true)
    expect(matchesAdvancedFilters(event, { startDateTime: new Date(2026, 7, 15, 10, 0) })).toBe(
      false,
    )
    expect(matchesAdvancedFilters(event, { startDateTime: null })).toBe(true)
  })

  it('matches and clears combined End Date & Time values', () => {
    expect(matchesAdvancedFilters(event, { endDateTime: new Date(2026, 7, 16, 12, 0) })).toBe(true)
    expect(matchesAdvancedFilters(event, { endDateTime: new Date(2026, 7, 16, 10, 0) })).toBe(false)
    expect(matchesAdvancedFilters(event, { endDateTime: null })).toBe(true)
  })

  it('combines Name and date-time filters without changing committee eligibility', () => {
    expect(
      matchesAdvancedFilters(event, {
        name: 'Annual',
        startDateTime: new Date(2026, 7, 15, 9, 0),
        endDateTime: new Date(2026, 7, 16, 12, 0),
      }),
    ).toBe(true)
  })

  it('matches Venue and Event Type filters individually and together', () => {
    const venueEvent = {
      ...event,
      venue: 'Shraddha Hall',
      eventTypeName: 'Community',
    }
    expect(matchesAdvancedFilters(venueEvent, { venue: 'Shraddha' })).toBe(true)
    expect(matchesAdvancedFilters(venueEvent, { eventTypeName: 'Community' })).toBe(true)
    expect(
      matchesAdvancedFilters(venueEvent, { venue: 'Shraddha', eventTypeName: 'Community' }),
    ).toBe(true)
    expect(matchesAdvancedFilters(venueEvent, { venue: 'Other', eventTypeName: 'Community' })).toBe(
      false,
    )
  })
})

describe('read-only event status options', () => {
  it('shows All, Scheduled, Ongoing, and Completed to read-only users with All selected by default', () => {
    const state = useEvents({}, { readOnly: true })

    expect(state.selectedStatus.value).toBe('All')
    expect(state.statusTabs.map(({ value }) => value)).toEqual([
      'All',
      'Scheduled',
      'Ongoing',
      'Completed',
    ])
  })

  it('keeps all status options for event managers', () => {
    const state = useEvents()

    expect(state.selectedStatus.value).toBe('All')
    expect(state.statusTabs.map(({ value }) => value)).toContain('Pending')
    expect(state.statusTabs.map(({ value }) => value)).toContain('Cancelled')
  })
})

describe('event sorting', () => {
  const events: Event[] = [
    event,
    {
      ...event,
      id: 'event-2',
      name: 'Bengaluru Workshop',
      eventTypeName: 'Workshop',
      startDate: '16/08/2026',
      endDate: '',
      startTime: '14:00',
      endTime: '',
    },
  ]

  it('sorts Event Name ascending and descending', () => {
    expect(sortEvents(events, 'name', 'asc').map((item) => item.name)).toEqual([
      'Annual Gathering',
      'Bengaluru Workshop',
    ])
    expect(sortEvents(events, 'name', 'desc').map((item) => item.name)).toEqual([
      'Bengaluru Workshop',
      'Annual Gathering',
    ])
  })

  it('sorts combined Start and End Date & Time chronologically', () => {
    expect(sortEvents(events, 'startDateTime', 'asc').map((item) => item.id)).toEqual([
      'event-1',
      'event-2',
    ])
    expect(sortEvents(events, 'endDateTime', 'asc').map((item) => item.id)).toEqual([
      'event-1',
      'event-2',
    ])
  })

  it('places missing End Date & Time values last in ascending order', () => {
    const sorted = sortEvents(events, 'endDateTime', 'asc')
    expect(sorted.at(-1)?.id).toBe('event-2')
  })

  it('sorts Event Type in both directions', () => {
    const typed = [
      { ...event, eventTypeName: 'Community' },
      { ...events[1], eventTypeName: 'Workshop' },
    ]
    expect(sortEvents(typed, 'eventTypeName', 'asc').map((item) => item.eventTypeName)).toEqual([
      'Community',
      'Workshop',
    ])
    expect(sortEvents(typed, 'eventTypeName', 'desc').map((item) => item.eventTypeName)).toEqual([
      'Workshop',
      'Community',
    ])
  })

  it('sorts Venue in both directions', () => {
    const venues = [
      { ...event, id: 'event-z', venue: 'Zulu Hall' },
      { ...event, id: 'event-a', venue: 'Alpha Hall' },
    ]
    expect(sortEvents(venues, 'venue', 'asc').map((item) => item.id)).toEqual([
      'event-a',
      'event-z',
    ])
    expect(sortEvents(venues, 'venue', 'desc').map((item) => item.id)).toEqual([
      'event-z',
      'event-a',
    ])
  })
})
