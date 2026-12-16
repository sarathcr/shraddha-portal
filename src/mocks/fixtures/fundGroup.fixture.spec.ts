import { beforeEach, describe, expect, it } from 'vitest'
import {
  findMockUser,
  fundGroupDetail,
  mockFundCollectionUsers,
  mockFundGroups,
  resetMockFundGroups,
  appendFundGroupHistory,
  mockFundGroupHistory,
} from './fundGroup.fixture'

describe('fundGroup fixture', () => {
  beforeEach(() => resetMockFundGroups())

  it('provides at least 6 users and 3 global fund groups', () => {
    expect(mockFundCollectionUsers.length).toBeGreaterThanOrEqual(6)
    expect(mockFundGroups.length).toBeGreaterThanOrEqual(3)
    mockFundGroups.forEach((group) => {
      expect(Object.keys(group).sort()).toEqual(
        ['coordinatorId', 'description', 'id', 'name', 'selectedUsers'].sort(),
      )
      expect(group.selectedUsers.length).toBeGreaterThan(0)
      group.selectedUsers.forEach((id) => expect(findMockUser(id)).not.toBeNull())
      expect(group.selectedUsers).toContain(group.coordinatorId)
    })
  })

  it('resolves members and coordinator in the detail', () => {
    expect(fundGroupDetail('fg-1')).toMatchObject({
      name: 'Annual Fund',
      members: [{ id: 'u1' }, { id: 'u3' }, { id: 'u4' }],
      coordinator: { name: 'Asha Nair' },
    })
    expect(fundGroupDetail('fg-3')?.coordinator).toMatchObject({ name: 'Meera Iyer' })
    expect(fundGroupDetail('missing')).toBeUndefined()
    expect(findMockUser(null)).toBeNull()
  })

  it('restores the seeds on reset', () => {
    mockFundGroups.splice(0)
    resetMockFundGroups()
    expect(mockFundGroups.map((g) => g.id)).toEqual(['fg-1', 'fg-2', 'fg-3'])
  })

  it('seeds history for every group and restores it on reset', () => {
    mockFundGroups.forEach((group) =>
      expect(mockFundGroupHistory[group.id]?.length).toBeGreaterThan(0),
    )
    appendFundGroupHistory('fg-2', 'Updated', 'Renamed')
    resetMockFundGroups()
    expect(mockFundGroupHistory['fg-2']).toHaveLength(1)
  })
})
