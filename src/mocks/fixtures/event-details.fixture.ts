import type { ApiResponse } from '@/shared/types'

export interface MockEventGalleryImage {
  id: string | number
  name: string
  url: string
  size?: number
}

export interface MockActivityHistoryDto {
  id: string
  module: string
  feature: string
  entityType: string
  entityId: string
  actionType: 'Created' | 'Updated' | 'StatusChanged'
  description: string
  performedByUserId: string
  performedByUserName: string
  createdAt: string
  actionSource: 'Manual' | 'CSV' | 'System'
  fieldChanges: Array<{
    fieldName: string
    previousValue: unknown
    currentValue: unknown
  }>
}

const galleryByEvent: Record<string, MockEventGalleryImage[]> = {
  'evt-1001': [
    {
      id: 1001,
      name: 'Traditional lamp.jpg',
      url: 'https://images.unsplash.com/photo-1606298855672-3efb7d3b7d2a?auto=format&fit=crop&w=1200&q=80',
    },
    {
      id: 1002,
      name: 'Rangoli celebration.jpg',
      url: 'https://images.unsplash.com/photo-1605283218548-0a8f3e03ad4d?auto=format&fit=crop&w=1200&q=80',
    },
    {
      id: 1003,
      name: 'Lantern festival.jpg',
      url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    },
    {
      id: 1004,
      name: 'Stage decorations.jpg',
      url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
    },
  ],
  'evt-1002': [
    {
      id: 2001,
      name: 'Health camp.jpg',
      url: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80',
    },
  ],
}

const historyByEvent: Record<string, MockActivityHistoryDto[]> = {}

const createGalleryHistory = (
  eventId: string,
  description: string,
  fileNames: string[],
): MockActivityHistoryDto => ({
  id: `${eventId}-gallery-history-${Date.now()}`,
  module: 'Events',
  feature: 'Event Gallery',
  entityType: 'Event',
  entityId: eventId,
  actionType: 'Updated',
  description,
  performedByUserId: 'user-1001',
  performedByUserName: 'Nisha Rao',
  createdAt: new Date().toISOString(),
  actionSource: 'Manual',
  fieldChanges: [
    {
      fieldName: 'Gallery',
      previousValue: null,
      currentValue: fileNames.join(', '),
    },
  ],
})

const ensureHistory = (eventId: string): MockActivityHistoryDto[] => {
  historyByEvent[eventId] ??= mockEventHistoryResponse(eventId).data ?? []
  return historyByEvent[eventId]
}

export const getMockEventGallery = (eventId: string): MockEventGalleryImage[] => [
  ...(galleryByEvent[eventId] ?? []),
]

export const addMockEventGalleryImages = (
  eventId: string,
  names: string[],
): MockEventGalleryImage[] => {
  const mockUrls = [
    'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80',
  ]
  const existing = galleryByEvent[eventId] ?? []
  const added = names.map((name, index) => ({
    id: Date.now() + index + 1,
    name,
    url: mockUrls[index % mockUrls.length],
  }))
  galleryByEvent[eventId] = [...existing, ...added]
  const history = ensureHistory(eventId)
  history.unshift(createGalleryHistory(eventId, 'Event gallery images uploaded.', names))
  return [...added]
}

export const removeMockEventGalleryImages = (
  eventId: string,
  imageIds: Array<string | number>,
): MockEventGalleryImage[] => {
  const existing = galleryByEvent[eventId] ?? []
  const removed = new Set(imageIds.map((id) => String(id)))
  const removedNames = existing
    .filter((image) => removed.has(String(image.id)))
    .map((image) => image.name)
  galleryByEvent[eventId] = existing.filter((image) => !removed.has(String(image.id)))
  if (removedNames.length) {
    const history = ensureHistory(eventId)
    history.unshift(createGalleryHistory(eventId, 'Event gallery images deleted.', removedNames))
  }
  return [...galleryByEvent[eventId]]
}

/* eslint-disable max-lines-per-function */
export const mockEventHistoryResponse = (
  eventId: string,
): ApiResponse<MockActivityHistoryDto[]> => {
  const baseHistory: MockActivityHistoryDto[] = [
    {
      id: `${eventId}-history-3`,
      module: 'Events',
      feature: 'Event',
      entityType: 'Event',
      entityId: eventId,
      actionType: 'StatusChanged',
      description: 'Event status changed.',
      performedByUserId: 'user-1001',
      performedByUserName: 'Nisha Rao',
      createdAt: '2026-11-26T10:30:00.000Z',
      actionSource: 'Manual',
      fieldChanges: [{ fieldName: 'Status', previousValue: 'Pending', currentValue: 'Scheduled' }],
    },
    {
      id: `${eventId}-history-2`,
      module: 'Events',
      feature: 'Event',
      entityType: 'Event',
      entityId: eventId,
      actionType: 'Updated',
      description: 'Event details updated.',
      performedByUserId: 'user-1001',
      performedByUserName: 'Nisha Rao',
      createdAt: '2026-11-25T15:15:00.000Z',
      actionSource: 'Manual',
      fieldChanges: [
        { fieldName: 'Venue', previousValue: 'Community Hall', currentValue: 'Shraddha Hall' },
        { fieldName: 'End Date & Time', previousValue: null, currentValue: '16-08-2026, 11:00 am' },
      ],
    },
    {
      id: `${eventId}-history-1`,
      module: 'Events',
      feature: 'Event',
      entityType: 'Event',
      entityId: eventId,
      actionType: 'Created',
      description: 'Event created.',
      performedByUserId: 'user-1001',
      performedByUserName: 'Nisha Rao',
      createdAt: '2026-11-20T09:00:00.000Z',
      actionSource: 'Manual',
      fieldChanges: [],
    },
  ]

  const data = [...(historyByEvent[eventId] ?? baseHistory)].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  )

  return {
    succeeded: true,
    message: 'Event history fetched successfully.',
    data,
    totalRecords: data.length,
    totalPages: 1,
    pageNumber: 1,
    pageSize: data.length,
  }
}
