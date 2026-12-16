import { describe, it, expect } from 'vitest'
import type { ActivityHistoryDto } from '@/shared/types/history.types'
import {
  MOCK_HISTORY_USER_ID,
  MOCK_HISTORY_ROLE_ID,
  mockUserHistory,
  mockRoleHistory,
  mockUserHistoryResponse,
  mockRoleHistoryResponse,
  mockEmptyHistoryResponse,
} from './history.fixture'

const STRING_FIELDS = [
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

const expectDtoContract = (items: ActivityHistoryDto[], entityType: string, entityId: string) => {
  for (const item of items) {
    for (const field of STRING_FIELDS) expect(typeof item[field]).toBe('string')
    expect(item.entityType).toBe(entityType)
    expect(item.entityId).toBe(entityId)
    expect(item.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/)
    expect(item.fieldChanges.length).toBeGreaterThan(0)
    for (const change of item.fieldChanges) {
      expect(Object.keys(change).sort()).toEqual(['currentValue', 'fieldName', 'previousValue'])
      expect(typeof change.fieldName).toBe('string')
    }
  }
  const times = items.map((h) => Date.parse(h.createdAt))
  expect(times).toEqual([...times].sort((a, b) => b - a))
}

const kinds = (items: ActivityHistoryDto[]) => items.map((h) => `${h.actionSource}:${h.actionType}`)

describe('history fixture', () => {
  it('serves user history matching the DTO contract, newest first', () => {
    expect(mockUserHistoryResponse).toEqual({ succeeded: true, data: mockUserHistory })
    expectDtoContract(mockUserHistory, 'User', MOCK_HISTORY_USER_ID)
    expect(kinds(mockUserHistory)).toEqual(
      expect.arrayContaining(['Manual:Created', 'CSV:Created', 'Manual:StatusChanged']),
    )
    const update = mockUserHistory.find((h) => h.actionType === 'Updated')!
    expect(update.fieldChanges.map((c) => c.fieldName)).toEqual(['Team', 'Roles'])
  })

  it('serves role history matching the DTO contract, newest first', () => {
    expect(mockRoleHistoryResponse).toEqual({ succeeded: true, data: mockRoleHistory })
    expectDtoContract(mockRoleHistory, 'Role', MOCK_HISTORY_ROLE_ID)
    expect(mockRoleHistory.map((h) => h.actionType)).toEqual([
      'StatusChanged',
      'Updated',
      'Created',
    ])
    const update = mockRoleHistory.find((h) => h.actionType === 'Updated')!
    expect(update.fieldChanges[0]!.fieldName).toBe('Permissions')
  })

  it('provides an empty response', () => {
    expect(mockEmptyHistoryResponse).toEqual({ succeeded: true, data: [] })
  })
})
