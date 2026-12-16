import { beforeEach, describe, it, expect } from 'vitest'
import { isMockHttpResponse, matchMockRoute } from './mockRegistry'
import { resetMockRequests } from './fixtures/request.fixture'
import { mockProfileData, mockProfileUpdateSuccess } from './fixtures/profile.fixture'
import {
  mockUserHistoryResponse,
  mockRoleHistoryResponse,
  mockCommitteeHistoryResponse,
  mockEmptyHistoryResponse,
  mockRequestTypeHistoryResponse,
} from './fixtures/history.fixture'
import { MOCK_ROLE_UPDATE_ERROR_ID, mockRoleUpdateErrorResponse } from './fixtures/roles.fixture'
import { mockModuleDeleteResponse, mockModulesResponse } from './fixtures/modules.fixture'
import {
  frontendAccessControlFixtures,
  mockMenuResponseForProfile,
} from './fixtures/frontendAccessControl.fixture'
import { mockEventTypeHistoryResponse } from './fixtures/event-types.fixture'
import { mockEventHistoryResponse } from './fixtures/event-details.fixture'
import { mockCommitteeResponse } from './fixtures/committee.fixture'
import {
  mockLivePermissionsResponse,
  mockPermissionsChangedError,
  mockUpdatedMenuResponse,
} from './fixtures/livePermissionRefresh.fixture'
import {
  armMockPermissionsChanged,
  resetMockPermissionRefresh,
} from './livePermissionRefreshRoutes'

describe('mockRegistry', () => {
  it('returns undefined when url is undefined or empty', () => {
    expect(matchMockRoute()).toBeUndefined()
    expect(matchMockRoute('')).toBeUndefined()
  })

  it('matches GET /authorization/users/{id} route', () => {
    const res = matchMockRoute('/authorization/users/1', 'GET')
    expect(res).toBe(mockProfileData)
  })

  it('returns the update success fixture for PUT /authorization/users/{id}', () => {
    expect(matchMockRoute('/authorization/users/1', 'PUT')).toMatchObject(mockProfileUpdateSuccess)
  })

  it('does not treat PUT toggleStatus as a user update', () => {
    expect(matchMockRoute('/authorization/users/1/toggleStatus', 'PUT')).toBeUndefined()
  })

  it('returns the user history for user-1001 instead of the profile mock', () => {
    expect(matchMockRoute('/authorization/users/user-1001/history', 'GET')).toBe(
      mockUserHistoryResponse,
    )
  })

  it('returns the role history for role-manager', () => {
    expect(matchMockRoute('/authorization/Roles/role-manager/history', 'GET')).toBe(
      mockRoleHistoryResponse,
    )
  })

  it('returns the 400 role update fixture for the designated error role', () => {
    const res = matchMockRoute(`/authorization/Roles/${MOCK_ROLE_UPDATE_ERROR_ID}`, 'PUT')
    expect(isMockHttpResponse(res)).toBe(true)
    expect(res).toMatchObject({
      status: 400,
      data: {
        succeeded: false,
        message: 'Validation failed',
        errorValue: 'Role permissions could not be updated.',
        data: null,
      },
    })
    expect((res as { data: unknown }).data).toEqual(mockRoleUpdateErrorResponse.data)
  })

  it('does not match role updates for any other role ID', () => {
    expect(matchMockRoute('/authorization/Roles/role-manager', 'PUT')).toBeUndefined()
    expect(
      matchMockRoute(`/authorization/Roles/${MOCK_ROLE_UPDATE_ERROR_ID}-2`, 'PUT'),
    ).toBeUndefined()
    expect(
      matchMockRoute(`/authorization/Roles/${MOCK_ROLE_UPDATE_ERROR_ID}`, 'GET'),
    ).toBeUndefined()
  })

  it('returns the committee history for committee-2026', () => {
    expect(matchMockRoute('/committee/committee-2026/history', 'GET')).toBe(
      mockCommitteeHistoryResponse,
    )
    expect(matchMockRoute('/committee/committee-2025/history', 'GET')).toBe(
      mockEmptyHistoryResponse,
    )
  })

  it('returns the request type history for id 1 and an empty one for others', () => {
    expect(matchMockRoute('/authorization/approvals/request-types/1/history', 'GET')).toBe(
      mockRequestTypeHistoryResponse,
    )
    expect(matchMockRoute('/authorization/approvals/request-types/2/history', 'GET')).toBe(
      mockEmptyHistoryResponse,
    )
  })

  it('returns an empty history for records without fixtures', () => {
    expect(matchMockRoute('/authorization/users/user-1002/history', 'GET')).toBe(
      mockEmptyHistoryResponse,
    )
    expect(matchMockRoute('/authorization/Roles/role-normal/history', 'GET')).toBe(
      mockEmptyHistoryResponse,
    )
  })

  it('returns the paginated user response for the existing listing API', () => {
    const response = matchMockRoute('/authorization/users/pagination', 'POST') as {
      succeeded: boolean
      data: Array<{ id: string; employeeId: string }>
      totalRecords: number
      totalPages: number
    }
    expect(response.succeeded).toBe(true)
    expect(response.data.length).toBeGreaterThan(1)
    expect(response.data[0]).toHaveProperty('employeeId')
    expect(response.data[0]).toHaveProperty('id')
    expect(response.totalRecords).toBe(response.data.length)
    expect(response.totalPages).toBe(1)
  })

  it('returns the committee list in the ApiResponse shape', () => {
    const response = matchMockRoute('/committee/pagination', 'POST') as {
      succeeded: boolean
      data: Array<{
        id: string
        year: string
        isActive: boolean
        coreMembers: Array<{ roles?: unknown[] }>
      }>
      totalRecords: number
    }
    expect(response.succeeded).toBe(true)
    expect(response.data.length).toBeGreaterThan(1)
    expect(response.data.some((c) => c.isActive)).toBe(true)
    expect(response.data.some((c) => !c.isActive)).toBe(true)
    expect(response.data.some((c) => c.coreMembers[0]?.roles?.length)).toBe(true)
    expect(response.totalRecords).toBe(response.data.length)
  })

  it('mocks existing user create and update operations', () => {
    expect(matchMockRoute('/authorization/users', 'POST')).toMatchObject({ succeeded: true })
    expect(matchMockRoute('/authorization/users/user-1001', 'PUT')).toMatchObject({
      succeeded: true,
    })
  })

  it('returns the upload success and structured validation response for CSV uploads', async () => {
    const validCsv = [
      'Name,Email,EmployeeId,DateOfBirth,Team,Role,Status',
      'New User,new.user@example.com,TR900,14/06/1991,Operations,Normal User,Active',
    ].join('\n')
    const successForm = new FormData()
    successForm.append('file', new File([validCsv], 'users.csv', { type: 'text/csv' }))

    const success = (await matchMockRoute(
      '/authorization/users/upload-csv',
      'POST',
      successForm,
    )) as {
      statusCode: number
      data: { successCount: number; failureCount: number; importedUsers: unknown[] }
    }
    expect(success).toMatchObject({ statusCode: 200, data: { successCount: 1, failureCount: 0 } })
    expect(success.data.importedUsers[0]).toMatchObject({ userSource: 'CSV' })

    const conflictingCsv = [
      'Name,Email,EmployeeId,DateOfBirth,Team,Role,Status',
      'Duplicate,nisha.rao@example.com,TR901,14/06/1991,Operations,Normal User,Active',
    ].join('\n')
    const conflictForm = new FormData()
    conflictForm.append('file', new File([conflictingCsv], 'users.csv', { type: 'text/csv' }))

    const conflict = await matchMockRoute('/authorization/users/upload-csv', 'POST', conflictForm)
    expect(isMockHttpResponse(conflict)).toBe(true)
    if (isMockHttpResponse(conflict)) {
      expect(conflict.status).toBe(422)
      expect(conflict.data).toMatchObject({
        errors: [
          {
            row: 2,
            column: 'Email',
            value: 'nisha.rao@example.com',
            reason: 'Email already exists in the database.',
          },
        ],
      })
    }
  })

  it('matches POST /authorization/forgot-password route', () => {
    const res = matchMockRoute('/authorization/forgot-password', 'POST')
    expect(res).toBeDefined()
  })

  it('matches GET /authorization/verify-reset-token route', () => {
    const res = matchMockRoute('/authorization/verify-reset-token', 'GET')
    expect(res).toBeDefined()
  })

  it('matches POST /authorization/reset-password route', () => {
    const res = matchMockRoute('/authorization/reset-password', 'POST')
    expect(res).toBeDefined()
  })

  describe('request management routes', () => {
    const BASE = ''
    const LIST_BODY = { pagination: { pageNumber: 1, pageSize: 10 }, filterMap: {} }
    const call = (url: string, method: string, body?: unknown) =>
      matchMockRoute(url, method, body) as {
        __mockHttpResponse: true
        status: number
        data: { succeeded: boolean; data: never; totalRecords?: number }
      }

    beforeEach(() => {
      resetMockRequests()
    })

    it('serves default-flow and eligible-approvers', () => {
      const flow = call(`${BASE}/default-flow`, 'GET')
      expect(flow.status).toBe(200)
      expect(flow.data.data).toMatchObject({ president: { userId: 12 } })

      const search = call(`${BASE}/eligible-approvers?search=hr%40`, 'GET')
      expect(search.data.data).toEqual([expect.objectContaining({ email: 'hr@shraddha.org' })])
    })

    it('does not let ID routes capture the paginated lists', () => {
      const mine = call(`${BASE}/requests/my-requests/pagination`, 'POST', LIST_BODY)
      expect(mine.status).toBe(200)
      expect(mine.data.totalRecords).toBe(10)
      expect(call(`${BASE}/pending/pagination`, 'POST', LIST_BODY).data.succeeded).toBe(true)
      expect(call(`${BASE}/assigned/pagination`, 'POST', LIST_BODY).data.succeeded).toBe(true)
    })

    it('accepts a JSON string body', () => {
      const mine = call(
        `${BASE}/requests/my-requests/pagination`,
        'POST',
        JSON.stringify(LIST_BODY),
      )
      expect(mine.data.totalRecords).toBe(10)
    })

    it('creates a request with HTTP 201', () => {
      const created = call(`${BASE}/requests`, 'POST', {
        title: 'New',
        description: '<p>Body</p>',
        requestTypeId: 2,
        stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
      })
      expect(created.status).toBe(201)
      expect(isMockHttpResponse(created)).toBe(true)
    })

    it('serves details and actions, including contract errors', () => {
      // Simulated caller defaults to the President
      expect(call(`${BASE}/requests/101`, 'GET').status).toBe(200)
      expect(call(`${BASE}/requests/103`, 'GET').status).toBe(200)
      expect(call(`${BASE}/requests/999`, 'GET').status).toBe(404)

      const approved = call(`${BASE}/101/action`, 'POST', { action: 'Approve' })
      expect(approved.status).toBe(200)
      expect(approved.data.data).toMatchObject({ currentStageOrder: 2 })

      const denied = call(`${BASE}/102/action`, 'POST', { action: 'Approve' })
      expect(denied.status).toBe(403)
      expect(denied.data.succeeded).toBe(false)
    })

    it('updates a request with PUT as the signed-in requester', () => {
      window.history.pushState({}, '', '/requests/101/edit')
      const updated = call(`${BASE}/requests/101`, 'PUT', {
        title: 'Edited',
        description: '<p>Body</p>',
        requestTypeId: 2,
        stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
      })
      window.history.pushState({}, '', '/')
      expect(updated.status).toBe(200)
      expect(updated.data.data).toMatchObject({ title: 'Edited', status: 'Pending' })
    })

    it('deletes a request with DELETE and drops it from every list', () => {
      window.history.pushState({}, '', '/requests')
      expect(call(`${BASE}/requests/101`, 'DELETE').status).toBe(200)
      window.history.pushState({}, '', '/')

      const all = { pagination: { pageNumber: 1, pageSize: 100 }, filterMap: {} }
      for (const list of ['requests/my-requests', 'pending', 'assigned']) {
        const rows = call(`${BASE}/${list}/pagination`, 'POST', all).data.data as { id: number }[]
        expect(rows.map((r) => r.id)).not.toContain(101)
      }
      expect(call(`${BASE}/requests/101`, 'GET').status).toBe(404)
    })

    it('leaves the request type and event routes to their own handlers', () => {
      call(`${BASE}/request-types/2`, 'DELETE')
      matchMockRoute('/Event/101', 'DELETE')
      matchMockRoute('/Event/101', 'PUT', {})
      expect(call(`${BASE}/requests/101`, 'GET').status).toBe(200)
    })

    it.each([
      ['/requests', 'GET'],
      ['/approvals', 'GET'],
      ['/approvals/101', 'GET'],
      ['/approvals/101/approve', 'POST'],
      ['/approvals/101/cancel', 'POST'],
      ['/approvals/101/concern', 'POST'],
      ['/approvals/101/resolve-concern', 'POST'],
      ['/approvals/101/revoke', 'POST'],
      ['/users/approvers', 'GET'],
      ['/api/v1/requests', 'GET'],
    ])('no longer serves the old route %s %s', (url, method) => {
      expect(matchMockRoute(url, method)).toBeUndefined()
    })
  })

  it('returns undefined for unmatched route or method', () => {
    expect(matchMockRoute('/api/unknown/endpoint', 'GET')).toBeUndefined()
    expect(matchMockRoute('/authorization/forgot-password', 'GET')).toBeUndefined()
  })

  describe('modules', () => {
    it('returns the module fixture for GET /authorization/modules, with or without a query', () => {
      expect(matchMockRoute('/authorization/modules', 'GET')).toBe(mockModulesResponse)
      expect(matchMockRoute('/authorization/modules?includeInactive=true', 'GET')).toBe(
        mockModulesResponse,
      )
    })

    it('returns empty history for module history instead of the list', () => {
      expect(matchMockRoute('/authorization/modules/6/history', 'GET')).toBe(
        mockEmptyHistoryResponse,
      )
      expect(matchMockRoute('/authorization/modules/history', 'GET')).toBe(mockEmptyHistoryResponse)
    })

    it('echoes the payload for create, update and status mutations', () => {
      const payload = { module: 'Reports', parentModuleId: null, isActive: true }
      expect(matchMockRoute('/authorization/modules', 'POST', JSON.stringify(payload))).toEqual({
        succeeded: true,
        message: 'Module created successfully.',
        data: payload,
      })
      expect(matchMockRoute('/authorization/modules/5', 'PUT', payload)).toMatchObject({
        message: 'Module updated successfully.',
        data: payload,
      })
      expect(
        matchMockRoute('/authorization/modules/5/status', 'PUT', { status: false }),
      ).toMatchObject({ message: 'Module status updated successfully.', data: { status: false } })
    })

    it('returns a delete result for DELETE /authorization/modules/{id}', () => {
      expect(matchMockRoute('/authorization/modules/5', 'DELETE')).toBe(mockModuleDeleteResponse)
    })
  })

  describe('frontend access control', () => {
    it('returns a grouped backend-shaped permission payload from the mock login endpoint', () => {
      const response = matchMockRoute('/authorization/login', 'POST', {
        email: 'reader@view-only.example',
      })

      expect(isMockHttpResponse(response)).toBe(true)
      expect(response).toMatchObject({
        status: 200,
        data: {
          userPermissions: frontendAccessControlFixtures.viewOnly,
        },
      })
    })

    it('returns the selected backend-shaped menu grants with canonical module identity', () => {
      const response = matchMockRoute('/authorization/menu?profile=restrictedSubmodule', 'GET')

      expect(isMockHttpResponse(response)).toBe(true)
      expect(response).toMatchObject({
        status: 200,
        data: [
          {
            moduleId: '13',
            module: 'Fund Groups',
            parentModuleId: 6,
            read: true,
            update: true,
            permissions: ['READ', 'UPDATE'],
          },
        ],
      })
    })
  })

  it('returns Event Type history records for a known ID', () => {
    const directResult = matchMockRoute('/committee/EventType/event-type-1/history', 'GET')
    const apiResult = matchMockRoute('/api/committee/EventType/event-type-1/history', 'GET')

    for (const result of [directResult, apiResult]) {
      expect(isMockHttpResponse(result)).toBe(true)
      expect(result).toMatchObject({
        status: 200,
        data: {
          succeeded: true,
          data: mockEventTypeHistoryResponse.data,
        },
      })
    }
  })

  it('returns paginated Event Type results for direct and gateway URLs', () => {
    const body = { pagination: { pageNumber: 1, pageSize: 10 } }

    for (const url of ['/committee/EventType/pagination', '/api/committee/EventType/pagination']) {
      const result = matchMockRoute(url, 'POST', body)
      expect(isMockHttpResponse(result)).toBe(true)
      expect(result).toMatchObject({
        status: 200,
        data: {
          succeeded: true,
          pageSize: 10,
          pageNumber: 1,
        },
      })
    }
  })

  it('rejects event creation for inactive committees and accepts active committees', () => {
    const inactive = matchMockRoute('/event/activity', 'POST', {
      name: 'Inactive committee event',
      committeeId: 'committee-2',
      eventTypeId: 'event-type-1',
      status: 'Scheduled',
    })
    expect(isMockHttpResponse(inactive)).toBe(true)
    expect(inactive).toMatchObject({
      status: 409,
      data: {
        succeeded: false,
        errorValue: 'Events cannot be created for an inactive committee.',
      },
    })

    const active = matchMockRoute('/event/activity', 'POST', {
      name: 'Active committee event',
      committeeId: 'committee-1',
      eventTypeId: 'event-type-1',
      status: 'Scheduled',
    })
    expect(isMockHttpResponse(active)).toBe(true)
    expect(active).toMatchObject({ status: 201, data: { succeeded: true } })
  })

  it('exposes active and inactive committee fixture statuses', () => {
    const result = matchMockRoute('/committee/CommitteeList', 'POST')
    expect(Array.isArray(result)).toBe(true)
    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'committee-1', isActive: true }),
        expect.objectContaining({ id: 'committee-2', isActive: false }),
      ]),
    )
  })

  it('returns mock Event Gallery and supports upload/delete mutations', async () => {
    const eventId = 'evt-gallery-test'
    const initial = await matchMockRoute(`/Event/${eventId}/gallery`, 'GET')
    expect(initial).toMatchObject({ __mockHttpResponse: true, data: { succeeded: true, data: [] } })

    const form = new FormData()
    form.append('files', new File(['image'], 'venue.jpg', { type: 'image/jpeg' }))
    const uploaded = await matchMockRoute(`/Event/${eventId}/gallery`, 'POST', form)
    expect(uploaded).toMatchObject({ __mockHttpResponse: true, data: { succeeded: true } })
    const uploadedData = (uploaded as { data: { data: Array<{ id: string }> } }).data.data

    const deleted = await matchMockRoute(
      `/Event/${eventId}/gallery`,
      'DELETE',
      JSON.stringify({ imageIds: [uploadedData[0]!.id] }),
    )
    expect(deleted).toMatchObject({ __mockHttpResponse: true, data: { succeeded: true, data: [] } })
  })

  it('returns latest-first mock Event History', () => {
    const eventId = 'evt-1001'
    const response = matchMockRoute(`/Event/${eventId}/history`, 'GET') as {
      succeeded: boolean
      data: Array<{ actionType: string }>
    }
    expect(response.succeeded).toBe(true)
    expect(response.data.map((entry) => entry.actionType)).toEqual([
      'StatusChanged',
      'Updated',
      'Created',
    ])
    expect(response).toEqual(mockEventHistoryResponse(eventId))
  })

  it('mocks bulk-delete success and validation responses', () => {
    const success = matchMockRoute('/authorization/users/bulk-delete', 'POST', {
      userIds: ['12', '15'],
    }) as { status: number; data: unknown }
    expect(success.status).toBe(200)
    expect(success.data).toMatchObject({
      succeeded: true,
      data: { deletedCount: 2, deletedUserIds: ['12', '15'] },
    })

    const invalid = matchMockRoute('/authorization/users/bulk-delete', 'POST', { userIds: [] }) as {
      status: number
      data: unknown
    }
    expect(invalid.status).toBe(422)
    expect(invalid.data).toMatchObject({ succeeded: false, errorValue: expect.any(String) })
  })
})

describe('live permission refresh mock routes', () => {
  beforeEach(() => resetMockPermissionRefresh())

  it('serves the /auth/permissions DTO', () => {
    expect(matchMockRoute('/authorization/auth/permissions', 'GET')).toEqual({
      __mockHttpResponse: true,
      status: 200,
      data: mockLivePermissionsResponse,
    })
  })

  it('fires the armed 4031 switch exactly once, then serves the updated /menu grants', () => {
    armMockPermissionsChanged(/\/event\//i)

    expect(matchMockRoute('/committee/pagination', 'POST')).toBe(mockCommitteeResponse)
    expect(matchMockRoute('/event/pagination', 'POST')).toEqual({
      __mockHttpResponse: true,
      status: 403,
      data: mockPermissionsChangedError,
    })
    expect(matchMockRoute('/event/pagination', 'POST')).toMatchObject({ status: 200 })
    expect(matchMockRoute('/authorization/menu', 'GET')).toMatchObject({
      status: 200,
      data: mockUpdatedMenuResponse,
    })
  })

  it('never trips the switch on the refresh flow’s own requests', () => {
    armMockPermissionsChanged()
    expect(matchMockRoute('/authorization/auth/permissions', 'GET')).toMatchObject({ status: 200 })
    expect(matchMockRoute('/authorization/modules', 'GET')).toBe(mockModulesResponse)
    expect(matchMockRoute('/authorization/menu', 'GET')).toMatchObject({ status: 200 })
    expect(matchMockRoute('/authorization/users/1', 'GET')).toMatchObject({ status: 403 })
  })

  it('leaves the default /menu route unchanged while the switch has not fired', () => {
    expect(matchMockRoute('/authorization/menu', 'GET')).toEqual({
      __mockHttpResponse: true,
      status: 200,
      data: mockMenuResponseForProfile('fullAccess'),
    })
  })
})
