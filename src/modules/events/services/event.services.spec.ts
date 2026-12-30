import { beforeEach, describe, expect, it, vi } from 'vitest'

const committeeApi = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('@/shared/constants', () => ({ committeeApi }))

import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  normalizeEventRecord,
  updateEvent,
} from './event.services'

beforeEach(() => {
  committeeApi.get.mockReset()
  committeeApi.post.mockReset()
  committeeApi.put.mockReset()
  committeeApi.delete.mockReset()
})

describe('normalizeEventRecord', () => {
  it('normalizes PascalCase live DTO fields', () => {
    const event = normalizeEventRecord({
      Id: 'event-1',
      Name: 'Annual Health Camp',
      Description: 'Health camp',
      CommitteeId: 'committee-1',
      EventTypeId: 'type-1',
      EventTypeName: 'Community Event',
      StartDate: '2026-11-27T12:08:00Z',
      EndDate: '2026-11-27T13:08:00Z',
      Status: 'Scheduled',
    })

    expect(event).toMatchObject({
      id: 'event-1',
      name: 'Annual Health Camp',
      committeeId: 'committee-1',
      eventTypeId: 'type-1',
      eventTypeName: 'Community Event',
      startDate: '2026-11-27',
      startTime: '17:38',
      endDate: '2026-11-27',
      endTime: '18:38',
      status: 'Scheduled',
    })
  })

  it('supports numeric status enums and nested Event Type objects', () => {
    const event = normalizeEventRecord({
      Id: 'event-2',
      Name: 'Cricket',
      EventType: { Id: 'type-2', Name: 'Sports' },
      Status: 1,
    })

    expect(event.eventTypeName).toBe('Sports')
    expect(event.status).toBe('Scheduled')
  })

  it('extracts nested associated request ID and name fields', () => {
    const event = normalizeEventRecord({
      Id: 'event-3',
      Name: 'Community Meeting',
      AssociatedRequest: {
        Id: 'request-42',
        Title: 'Approved Community Request',
      },
    })

    expect(event.requestId).toBe('request-42')
    expect(event.requestName).toBe('Approved Community Request')
  })

  it('extracts scalar associated request name and ID fields', () => {
    const event = normalizeEventRecord({
      Id: 'event-4',
      Name: 'Community Workshop',
      AssociatedRequest: 'Approved Workshop Request',
    })

    expect(event.requestId).toBe('Approved Workshop Request')
    expect(event.requestName).toBe('Approved Workshop Request')
  })

  it('extracts banner image URLs from alternate live DTO fields', () => {
    const event = normalizeEventRecord({
      Id: 'event-5',
      Name: 'Banner Event',
      BannerImage: { Url: 'https://cdn.example.com/banner.jpg' },
    })

    expect(event.imageUrl).toBe('https://cdn.example.com/banner.jpg')
  })
})

describe('Event API routes', () => {
  it('uses exact detail, pagination, create, update, and delete routes', async () => {
    committeeApi.get.mockResolvedValue({
      data: { succeeded: true, data: { Id: 'event-1', Name: 'Annual Health Camp' } },
    })
    committeeApi.post.mockResolvedValue({ data: { succeeded: true, data: [] } })
    committeeApi.put.mockResolvedValue({ data: { succeeded: true, data: {} } })
    committeeApi.delete.mockResolvedValue({ data: { succeeded: true, data: { id: 'event-1' } } })

    await getEventById('event-1')
    await getEvents(1, 20)
    await createEvent({} as never)
    await updateEvent('event-1', {} as never)
    await deleteEvent('event-1')

    expect(committeeApi.get).toHaveBeenCalledWith('/event/event-1')
    expect(committeeApi.post).toHaveBeenCalledWith('/event/pagination', {
      pagination: { pageNumber: 1, pageSize: 20 },
      filterMap: {},
    })
    expect(committeeApi.post).toHaveBeenCalledWith('/event/activity', {})
    expect(committeeApi.put).toHaveBeenCalledWith('/event/activity/event-1', {})
    expect(committeeApi.delete).toHaveBeenCalledWith('/event/event-1')
  })
})
