import { describe, it, expect, beforeEach } from 'vitest'
import type { ActivityHistoryDto } from '@/shared/types/history.types'
import {
  getMockEventGallery,
  addMockEventGalleryImages,
  removeMockEventGalleryImages,
  mockEventHistoryResponse,
  type MockEventGalleryImage,
  type MockActivityHistoryDto,
} from './event-details.fixture'

// ── Gallery fixture contract ────────────────────────────────────────────────

const expectGalleryImageContract = (image: MockEventGalleryImage): void => {
  expect(['string', 'number']).toContain(typeof image.id)
  if (typeof image.id === 'string') expect(image.id.length).toBeGreaterThan(0)
  if (typeof image.id === 'number') expect(Number.isInteger(image.id)).toBe(true)
  expect(typeof image.name).toBe('string')
  expect(typeof image.url).toBe('string')
  expect(image.url).toMatch(/^https?:\/\//)
}

describe('event-details fixture — Gallery', () => {
  it('returns seeded images for evt-1001 conforming to EventGalleryImage contract', () => {
    const images = getMockEventGallery('evt-1001')
    expect(images.length).toBeGreaterThan(0)
    for (const img of images) expectGalleryImageContract(img)
  })

  it('returns seeded images for evt-1002', () => {
    const images = getMockEventGallery('evt-1002')
    expect(images.length).toBeGreaterThan(0)
    for (const img of images) expectGalleryImageContract(img)
  })

  it('returns empty array for an unknown event (empty state)', () => {
    expect(getMockEventGallery('unknown-evt')).toEqual([])
  })

  it('returns a fresh copy on each call (no aliasing)', () => {
    const a = getMockEventGallery('evt-1001')
    const b = getMockEventGallery('evt-1001')
    expect(a).not.toBe(b)
    expect(a).toEqual(b)
  })
})

describe('event-details fixture — Gallery upload', () => {
  const TEST_EVENT = 'fixture-test-upload-evt'

  beforeEach(() => {
    // ensure clean state: remove any previous test images
    const existing = getMockEventGallery(TEST_EVENT)
    if (existing.length)
      removeMockEventGalleryImages(
        TEST_EVENT,
        existing.map((i) => i.id),
      )
  })

  it('adds images and returns the uploaded batch conforming to contract', () => {
    const added = addMockEventGalleryImages(TEST_EVENT, ['photo1.jpg', 'photo2.jpg'])
    expect(added).toHaveLength(2)
    for (const img of added) expectGalleryImageContract(img)
    expect(added[0]!.name).toBe('photo1.jpg')
    expect(added[1]!.name).toBe('photo2.jpg')
  })

  it('appends to existing images and all names are present', () => {
    addMockEventGalleryImages(TEST_EVENT, ['first.jpg', 'second.jpg'])
    const all = getMockEventGallery(TEST_EVENT)
    expect(all).toHaveLength(2)
    expect(all.map((i) => i.name)).toEqual(['first.jpg', 'second.jpg'])
    // IDs must be valid non-empty strings or integer IDs.
    for (const img of all) {
      expect(['string', 'number']).toContain(typeof img.id)
      if (typeof img.id === 'string') expect(img.id.length).toBeGreaterThan(0)
      if (typeof img.id === 'number') expect(Number.isInteger(img.id)).toBe(true)
    }
  })
})

describe('event-details fixture — Gallery delete', () => {
  const TEST_EVENT = 'fixture-test-delete-evt'

  beforeEach(() => {
    const existing = getMockEventGallery(TEST_EVENT)
    if (existing.length)
      removeMockEventGalleryImages(
        TEST_EVENT,
        existing.map((i) => i.id),
      )
    addMockEventGalleryImages(TEST_EVENT, ['img-a.jpg', 'img-b.jpg', 'img-c.jpg'])
  })

  it('removes only the specified image IDs', () => {
    const before = getMockEventGallery(TEST_EVENT)
    const toRemove = [before[0]!.id]
    removeMockEventGalleryImages(TEST_EVENT, toRemove)
    const after = getMockEventGallery(TEST_EVENT)
    expect(after).toHaveLength(2)
    expect(after.map((i) => i.id)).not.toContain(toRemove[0])
  })

  it('returns the remaining images after deletion', () => {
    const all = getMockEventGallery(TEST_EVENT)
    const remaining = removeMockEventGalleryImages(TEST_EVENT, [all[0]!.id])
    expect(remaining).toHaveLength(2)
    expect(remaining.every((i) => i.id !== all[0]!.id)).toBe(true)
  })

  it('handles deletion of all images leaving empty gallery state', () => {
    const all = getMockEventGallery(TEST_EVENT)
    removeMockEventGalleryImages(
      TEST_EVENT,
      all.map((i) => i.id),
    )
    expect(getMockEventGallery(TEST_EVENT)).toHaveLength(0)
  })

  it('is idempotent for already-deleted IDs', () => {
    const all = getMockEventGallery(TEST_EVENT)
    removeMockEventGalleryImages(TEST_EVENT, [all[0]!.id])
    const second = removeMockEventGalleryImages(TEST_EVENT, [all[0]!.id])
    expect(second).toHaveLength(2)
  })
})

// ── History fixture contract ────────────────────────────────────────────────

const STRING_HISTORY_FIELDS = [
  'id',
  'module',
  'feature',
  'entityType',
  'entityId',
  'actionType',
  'description',
  'performedByUserId',
  'performedByUserName',
  'actionSource',
] as const

const expectHistoryDtoContract = (dto: MockActivityHistoryDto, entityId: string): void => {
  for (const field of STRING_HISTORY_FIELDS) {
    expect(typeof dto[field]).toBe('string')
  }
  expect(dto.entityId).toBe(entityId)
  expect(dto.entityType).toBe('Event')
  expect(dto.module).toBe('Events')
  expect(dto.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/)
  expect(Array.isArray(dto.fieldChanges)).toBe(true)
  for (const change of dto.fieldChanges) {
    expect(typeof change.fieldName).toBe('string')
    expect(Object.keys(change).sort()).toEqual(['currentValue', 'fieldName', 'previousValue'])
  }
}

describe('event-details fixture — Event History', () => {
  it('returns an ApiResponse wrapper with succeeded true', () => {
    const response = mockEventHistoryResponse('evt-1001')
    expect(response.succeeded).toBe(true)
    expect(typeof response.message).toBe('string')
    expect(Array.isArray(response.data)).toBe(true)
    expect(typeof response.totalRecords).toBe('number')
  })

  it('returns history entries conforming to ActivityHistoryDto contract', () => {
    const response = mockEventHistoryResponse('evt-1001')
    expect(response.data!.length).toBeGreaterThan(0)
    for (const entry of response.data!) {
      expectHistoryDtoContract(entry as MockActivityHistoryDto, 'evt-1001')
    }
  })

  it('entries are ordered newest first (latest-first chronological order)', () => {
    const response = mockEventHistoryResponse('evt-1001')
    const times = response.data!.map((e) => Date.parse((e as ActivityHistoryDto).createdAt))
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })

  it('covers Created, Updated, and StatusChanged action types', () => {
    const response = mockEventHistoryResponse('evt-1001')
    const actionTypes = new Set(response.data!.map((e) => (e as ActivityHistoryDto).actionType))
    expect(actionTypes.has('Created')).toBe(true)
    expect(actionTypes.has('Updated')).toBe(true)
    expect(actionTypes.has('StatusChanged')).toBe(true)
  })

  it('Updated entry includes previous/current field diffs', () => {
    const response = mockEventHistoryResponse('evt-1001')
    const updated = response.data!.find(
      (e) => (e as ActivityHistoryDto).actionType === 'Updated',
    ) as MockActivityHistoryDto | undefined
    expect(updated).toBeDefined()
    expect(updated!.fieldChanges.length).toBeGreaterThan(0)
    const hasNonNull = updated!.fieldChanges.some(
      (c) => c.previousValue !== null || c.currentValue !== null,
    )
    expect(hasNonNull).toBe(true)
  })

  it('StatusChanged entry identifies previous and current status values', () => {
    const response = mockEventHistoryResponse('evt-1001')
    const statusChange = response.data!.find(
      (e) => (e as ActivityHistoryDto).actionType === 'StatusChanged',
    ) as MockActivityHistoryDto | undefined
    expect(statusChange).toBeDefined()
    const statusField = statusChange!.fieldChanges.find((c) => c.fieldName === 'Status')
    expect(statusField).toBeDefined()
    expect(statusField!.previousValue).not.toBeNull()
    expect(statusField!.currentValue).not.toBeNull()
  })

  it('adapts entityId per request (parametric history by event)', () => {
    const r1 = mockEventHistoryResponse('evt-1001')
    const r2 = mockEventHistoryResponse('evt-9999')
    expect(r1.data![0]!.entityId).toBe('evt-1001')
    expect(r2.data![0]!.entityId).toBe('evt-9999')
  })
})
