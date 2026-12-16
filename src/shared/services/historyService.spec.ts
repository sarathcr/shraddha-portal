import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getHistoryByEntity, toHistoryValue } from './historyService'
import {
  mockUserHistoryResponse,
  mockRoleHistoryResponse,
  mockCommitteeHistoryResponse,
  mockRequestTypeHistoryResponse,
} from '@/mocks/fixtures/history.fixture'
import { mockEventTypeHistoryResponse } from '@/mocks/fixtures/event-types.fixture'

const apiGet = vi.hoisted(() => vi.fn())
const committeeGet = vi.hoisted(() => vi.fn())
const approvalGet = vi.hoisted(() => vi.fn())
const financeGet = vi.hoisted(() => vi.fn())
vi.mock('@/shared/constants', () => ({
  api: { get: apiGet },
  committeeApi: { get: committeeGet },
  approvalApi: { get: approvalGet },
  financeApi: { get: financeGet },
}))

describe('historyService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requests user history and maps every field change', async () => {
    apiGet.mockResolvedValue({ data: mockUserHistoryResponse })
    const entries = await getHistoryByEntity('user', 'user-1001')

    expect(apiGet).toHaveBeenCalledWith('/users/user-1001/history')
    expect(entries.map((e) => e.id)).toEqual(mockUserHistoryResponse.data!.map((d) => d.id))
    expect(entries[1]).toEqual({
      id: 'audit-1003',
      action: 'Updated',
      user: 'Priya Nair',
      description: 'Updated user Nisha Rao',
      source: 'Manual',
      changes: [
        { field: 'Team', oldValue: 'Finance', newValue: 'Operations' },
        { field: 'Roles', oldValue: 'Manager', newValue: 'Normal User' },
      ],
      date: '2026-10-28T09:45:00Z',
    })
  })

  it('preserves null values', async () => {
    apiGet.mockResolvedValue({ data: mockUserHistoryResponse })
    const entries = await getHistoryByEntity('user', 'user-1001')
    const created = entries.find((e) => e.id === 'audit-1002')!
    expect(created.source).toBe('CSV')
    expect(created.changes![0]).toEqual({ field: 'Name', oldValue: null, newValue: 'Nisha Rao' })
  })

  it('requests role history for the given role', async () => {
    apiGet.mockResolvedValue({ data: mockRoleHistoryResponse })
    const entries = await getHistoryByEntity('role', 'role-manager')

    expect(apiGet).toHaveBeenCalledWith('/Roles/role-manager/history')
    expect(entries.map((e) => e.action)).toEqual(['StatusChanged', 'Updated', 'Created'])
    expect(entries[1]!.changes).toEqual([
      {
        field: 'Permissions',
        oldValue: 'RolesAndAccess: [Read]',
        newValue: 'RolesAndAccess: [Read, Update]',
      },
    ])
  })

  it('returns an empty list for an empty response', async () => {
    apiGet.mockResolvedValue({ data: { succeeded: true, data: [] } })
    await expect(getHistoryByEntity('user', 'user-1002')).resolves.toEqual([])
  })

  it('throws when the API reports failure', async () => {
    apiGet.mockResolvedValue({ data: { succeeded: false, message: 'Denied' } })
    await expect(getHistoryByEntity('role', 'role-manager')).rejects.toThrow('Denied')
    apiGet.mockResolvedValue({ data: { succeeded: false } })
    await expect(getHistoryByEntity('user', 'user-1001')).rejects.toThrow('Failed to load history.')
  })

  it('does not call the API without an id', async () => {
    await expect(getHistoryByEntity('user')).resolves.toEqual([])
    await expect(getHistoryByEntity('role')).resolves.toEqual([])
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('requests committee history through the committee client, newest first', async () => {
    const reversed = [...mockCommitteeHistoryResponse.data!].reverse()
    committeeGet.mockResolvedValue({ data: { succeeded: true, data: reversed } })
    const entries = await getHistoryByEntity('committee', 'committee-2026')

    expect(committeeGet).toHaveBeenCalledWith('/committee-2026/history')
    expect(apiGet).not.toHaveBeenCalled()
    expect(entries.map((e) => e.id)).toEqual(['audit-3003', 'audit-3002', 'audit-3001'])
    expect(entries[1]!.changes![0]).toEqual({
      field: 'EndDate',
      oldValue: '2027-03-31',
      newValue: '2027-04-30',
    })
  })

  it('requests event history through the committee client, newest first', async () => {
    committeeGet.mockResolvedValue({
      data: {
        succeeded: true,
        data: [
          {
            id: 'event-audit-old',
            module: 'Committee',
            feature: 'Events',
            entityType: 'Event',
            entityId: 'event-1',
            actionType: 'Created',
            description: 'Event created',
            performedByUserId: 'u1',
            performedByUserName: 'Priya Nair',
            createdAt: '2026-10-28T09:00:00Z',
            actionSource: 'Manual',
            fieldChanges: [],
          },
          {
            id: 'event-audit-new',
            module: 'Committee',
            feature: 'Events',
            entityType: 'Event',
            entityId: 'event-1',
            actionType: 'Updated',
            description: 'Banner updated',
            performedByUserId: 'u2',
            performedByUserName: 'Admin',
            createdAt: '2026-10-29T09:00:00Z',
            actionSource: 'Manual',
            fieldChanges: [
              {
                fieldName: 'BannerImage',
                previousValue: 'https://cdn.example.com/old-banner.jpg',
                currentValue: 'new-banner.jpg',
              },
            ],
          },
        ],
      },
    })

    const entries = await getHistoryByEntity('event', 'event-1')

    expect(committeeGet).toHaveBeenCalledWith('/Event/event-1/history')
    expect(entries.map((entry) => entry.id)).toEqual(['event-audit-new', 'event-audit-old'])
    expect(entries[0]?.changes).toEqual([
      {
        field: 'BannerImage',
        oldValue: 'https://cdn.example.com/old-banner.jpg',
        newValue: 'new-banner.jpg',
      },
    ])
  })

  it('throws when committee history fails and skips the call without an id', async () => {
    committeeGet.mockResolvedValue({ data: { succeeded: false, message: 'Nope' } })
    await expect(getHistoryByEntity('committee', 'c1')).rejects.toThrow('Nope')
    committeeGet.mockClear()
    await expect(getHistoryByEntity('committee')).resolves.toEqual([])
    expect(committeeGet).not.toHaveBeenCalled()
  })

  it('requests module history with an id, and all modules history without an id', async () => {
    apiGet.mockResolvedValueOnce({
      data: {
        succeeded: true,
        data: [
          {
            id: 'mod-1',
            actionType: 'Created',
            performedByUserName: 'Admin',
            description: 'Created module Finance',
            actionSource: 'Manual',
            fieldChanges: [{ fieldName: 'Module', previousValue: null, currentValue: 'Finance' }],
            createdAt: '2026-11-01T10:00:00Z',
          },
        ],
      },
    })
    const entriesWithId = await getHistoryByEntity('module', '6')
    expect(apiGet).toHaveBeenCalledWith('/modules/6/history')
    expect(entriesWithId).toHaveLength(1)
    expect(entriesWithId[0].action).toBe('Created')

    apiGet.mockResolvedValueOnce({
      data: {
        succeeded: true,
        data: [],
      },
    })
    await getHistoryByEntity('module')
    expect(apiGet).toHaveBeenCalledWith('/modules/history')
  })

  it('keeps the placeholder data for other entities', async () => {
    const team = await getHistoryByEntity('team', 'team-1')
    expect(team.map((r) => r.field)).toEqual([undefined, 'Team Name'])
    expect((await getHistoryByEntity('eventType')).length).toBe(0)
    expect(await getHistoryByEntity('event')).toEqual([])
    expect(apiGet).not.toHaveBeenCalled()
  })

  describe('toHistoryValue', () => {
    it('keeps strings and nulls', () => {
      expect(toHistoryValue('Manager')).toBe('Manager')
      expect(toHistoryValue(null)).toBeNull()
      expect(toHistoryValue(undefined)).toBeNull()
    })

    it('stringifies booleans and numbers', () => {
      expect(toHistoryValue(true)).toBe('true')
      expect(toHistoryValue(false)).toBe('false')
      expect(toHistoryValue(3)).toBe('3')
    })

    it('joins primitive arrays as a comma list', () => {
      expect(toHistoryValue(['Manager', 'Normal User'])).toBe('Manager, Normal User')
    })

    it('formats permission maps in the "Module: [A, B]" form', () => {
      expect(toHistoryValue({ RolesAndAccess: ['Read', 'Update'], Committee: ['Read'] })).toBe(
        'RolesAndAccess: [Read, Update]; Committee: [Read]',
      )
    })

    it('maps non-string field values from the API without throwing', async () => {
      apiGet.mockResolvedValue({
        data: {
          succeeded: true,
          data: [
            {
              ...mockRoleHistoryResponse.data![0]!,
              fieldChanges: [{ fieldName: 'IsActive', previousValue: false, currentValue: true }],
            },
          ],
        },
      })
      const [entry] = await getHistoryByEntity('role', 'role-manager')
      expect(entry!.changes).toEqual([{ field: 'IsActive', oldValue: 'false', newValue: 'true' }])
    })

    it('formats the API role permission list as "Module: [A, B]"', () => {
      expect(
        toHistoryValue([
          { moduleId: 1, moduleName: 'Dashboard', permissions: ['CREATE', 'READ'] },
          { moduleId: 2, moduleName: 'Roles And Access', permissions: ['READ'] },
        ]),
      ).toBe('Dashboard: [CREATE, READ]; Roles And Access: [READ]')
    })
  })

  it('requests request type history from the approvals route, newest first', async () => {
    const reversed = [...mockRequestTypeHistoryResponse.data!].reverse()
    approvalGet.mockResolvedValue({ data: { succeeded: true, data: reversed } })
    const entries = await getHistoryByEntity('requestType', 7)

    expect(approvalGet).toHaveBeenCalledWith('/request-types/7/history')
    expect(entries.map((e) => e.id)).toEqual([
      'audit-4004',
      'audit-4003',
      'audit-4002',
      'audit-4001',
    ])
    expect(entries[0]!.changes![0]).toEqual({
      field: 'RequiresEventLogistics',
      oldValue: 'false',
      newValue: 'true',
    })
  })

  it('throws when request type history fails and skips the call without an id', async () => {
    approvalGet.mockResolvedValue({ data: { succeeded: false, message: 'Nope' } })
    await expect(getHistoryByEntity('requestType', 1)).rejects.toThrow('Nope')
    approvalGet.mockClear()
    await expect(getHistoryByEntity('requestType')).resolves.toEqual([])
    expect(approvalGet).not.toHaveBeenCalled()
  })

  it('requests voluntary contribution history newest first', async () => {
    financeGet.mockResolvedValue({
      data: {
        succeeded: true,
        data: [
          { ...mockUserHistoryResponse.data![0]!, id: 'old', createdAt: '2026-01-01T00:00:00Z' },
          { ...mockUserHistoryResponse.data![0]!, id: 'new', createdAt: '2026-02-01T00:00:00Z' },
        ],
      },
    })
    const entries = await getHistoryByEntity('voluntaryContribution', 'vc 1')
    expect(financeGet).toHaveBeenCalledWith('/voluntary/vc%201/history')
    expect(entries.map((e) => e.id)).toEqual(['new', 'old'])
    await expect(getHistoryByEntity('voluntaryContribution')).resolves.toEqual([])
  })

  it('requests fund group history newest first', async () => {
    financeGet.mockResolvedValue({
      data: {
        succeeded: true,
        data: [
          { ...mockUserHistoryResponse.data![0]!, id: 'old', createdAt: '2026-01-01T00:00:00Z' },
          { ...mockUserHistoryResponse.data![0]!, id: 'new', createdAt: '2026-02-01T00:00:00Z' },
        ],
      },
    })
    const entries = await getHistoryByEntity('fundGroup', 'fg 1')
    expect(financeGet).toHaveBeenCalledWith('/fg%201/history')
    expect(entries.map((e) => e.id)).toEqual(['new', 'old'])
    await expect(getHistoryByEntity('fundGroup')).resolves.toEqual([])
  })

  it('requests Event Type history and maps audit field changes', async () => {
    committeeGet.mockResolvedValue({
      data: mockEventTypeHistoryResponse,
    })

    const entries = await getHistoryByEntity('eventType', 'event-type-1')

    expect(committeeGet).toHaveBeenCalledWith('/EventType/event-type-1/history')
    expect(entries).toHaveLength(2)
    expect(entries[0]!.changes![0]).toEqual({
      field: 'Description',
      oldValue: 'Community event.',
      newValue: 'Request-backed community event.',
    })
  })
})
