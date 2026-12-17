import { mockProfileData, mockProfileUpdateSuccess } from './fixtures/profile.fixture'
import {
  mockForgotPasswordResponse,
  mockVerifyTokenResponse,
  mockResetPasswordResponse,
} from './fixtures/forgotPassword.fixture'
import {
  mockUserManagementResponse,
  mockUserCsvUploadSuccess,
  mockUserCsvUploadValidationError,
  mockBulkDeleteUsersResponse,
  mockBulkDeleteUsersValidationError,
} from './fixtures/userManagement.fixture'
import { fundCollectionRoutes } from './fundCollectionRoutes'
import { fundGroupRoutes } from './fundGroupRoutes'
import { dashboardRoutes } from './dashboardRoutes'
import { isMockHttpResponse, mockHttpResponse, type MockHttpResponse } from './mockHttpResponse'
import { mockCommitteeResponse } from './fixtures/committee.fixture'
import { mockCommitteeList, mockEventList } from './fixtures/events.fixture'
import {
  addMockEventGalleryImages,
  getMockEventGallery,
  mockEventHistoryResponse,
  removeMockEventGalleryImages,
} from './fixtures/event-details.fixture'
import {
  mockEventTypesFixture,
  mockEventTypeHistoryResponse,
  normalizeEventTypeFixture,
  type EventTypeMutationPayload,
} from './fixtures/event-types.fixture'
import {
  MOCK_HISTORY_USER_ID,
  MOCK_HISTORY_ROLE_ID,
  MOCK_HISTORY_COMMITTEE_ID,
  mockCommitteeHistoryResponse,
  mockUserHistoryResponse,
  mockRoleHistoryResponse,
  mockEmptyHistoryResponse,
} from './fixtures/history.fixture'
import { MOCK_ROLE_UPDATE_ERROR_ID, mockRoleUpdateErrorResponse } from './fixtures/roles.fixture'
import { moduleMockRoutes } from './moduleMockRoutes'
import {
  livePermissionRefreshRoutes,
  takeMockPermissionsChanged,
} from './livePermissionRefreshRoutes'
import { requestTypeRoutes } from './requestTypeRoutes'
import { committeeEligibilityRoutes } from './committeeEligibilityRoutes'
import {
  createRequest,
  deleteRequest,
  getApprovedEventRequests,
  getAssignedPage,
  getDefaultFlow,
  getMyRequestsPage,
  getPendingPage,
  getRequestDetails,
  mockRequester,
  resolveMockCaller,
  searchEligibleApprovers,
  submitWorkflowAction,
  updateRequest,
  type MockResult,
} from './fixtures/request.fixture'
import type {
  ApprovalActionPayload,
  CreateRequestApiPayload,
  ListQueryBody,
} from '@/modules/request-management/types/request.api.types'

export interface MockRoute {
  pathMatcher: (url: string, method?: string) => boolean
  handler: (url: string, method?: string, body?: unknown) => unknown | Promise<unknown>
}
function parseBody<T>(body: unknown): T {
  if (typeof body === 'string')
    try {
      return JSON.parse(body) as T
    } catch {
      return body as unknown as T
    }
  return body as T
}
const isGet = (method?: string): boolean => !method || method.toUpperCase() === 'GET'
const isPost = (method?: string): boolean => method?.toUpperCase() === 'POST'

export { isMockHttpResponse, mockHttpResponse, type MockHttpResponse }
const readUploadFile = async (file: Blob): Promise<string> => {
  if (typeof file.text === 'function') return file.text()
  if (typeof FileReader !== 'undefined') {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read uploaded file'))
      reader.readAsText(file as Blob)
    })
  }
  const buffer =
    file instanceof ArrayBuffer ? new Uint8Array(file) : new Uint8Array(await file.arrayBuffer())
  return new TextDecoder().decode(buffer)
}
const toHttpResponse = (result: MockResult): MockHttpResponse =>
  mockHttpResponse(result.status, result.data)
function extractQueryParam(url: string, param: string): string | undefined {
  const parts = url.split('?')
  if (parts.length < 2) return undefined
  return new URLSearchParams(parts[1]).get(param) || undefined
}

const eventTypesStore = mockEventTypesFixture.map((item) => ({ ...item }))

export const mockRoutes: MockRoute[] = [
  // Role list and opt-in scenarios; must precede the default user list route
  ...committeeEligibilityRoutes,
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' &&
      /(?:\/api)?\/committee\/EventType\/pagination\/?.*$/i.test(url),
    handler: (_url, _method, body) => {
      const payload = parseBody<{ pagination?: { pageNumber?: number; pageSize?: number } }>(body)
      const pageSize = Math.max(1, payload.pagination?.pageSize ?? 10)
      const totalRecords = eventTypesStore.length
      const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize))
      const requestedPage = Math.max(1, payload.pagination?.pageNumber ?? 1)
      const pageNumber = Math.min(requestedPage, totalPages)
      const start = (pageNumber - 1) * pageSize
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event types fetched successfully.',
        data: eventTypesStore.slice(start, start + pageSize),
        totalRecords,
        totalPages,
        pageNumber,
        pageSize,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'GET' &&
      /(?:\/api)?\/committee\/EventType\/[^/]+\/history\/?.*$/i.test(url),
    handler: (url) => {
      const id = /(?:\/api)?\/committee\/EventType\/([^/]+)\/history\/?.*$/i.exec(url)?.[1]
      const response = {
        ...mockEventTypeHistoryResponse,
        data:
          mockEventTypeHistoryResponse.data?.map((entry) => ({
            ...entry,
            entityId: id || entry.entityId,
          })) ?? [],
      }
      return mockHttpResponse(200, response)
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'GET' && /\/api\/event-types(?:\/[^/]+\/history)?\/?$/i.test(url),
    handler: (url) => {
      const historyMatch = /\/api\/event-types\/([^/]+)\/history\/?$/i.exec(url)
      if (historyMatch) {
        return mockHttpResponse(200, {
          succeeded: true,
          message: 'Event type history fetched successfully.',
          data: [],
          totalRecords: 0,
        })
      }
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event types fetched successfully.',
        data: eventTypesStore,
        totalRecords: eventTypesStore.length,
        totalPages: 1,
        pageNumber: 1,
        pageSize: eventTypesStore.length,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' &&
      /(?:\/api\/event-types|\/committee\/EventType)(?:\/)?$/i.test(url),
    handler: (_url, _method, body) => {
      const payload = parseBody<EventTypeMutationPayload>(body)
      const name = String(payload.name ?? payload.eventTypeName ?? '').trim()
      if (!name) {
        return mockHttpResponse(400, { succeeded: false, message: 'Event Type Name is required.' })
      }
      if (
        eventTypesStore.some(
          (item) => (item.name ?? item.eventTypeName).toLowerCase() === name.toLowerCase(),
        )
      ) {
        return mockHttpResponse(409, {
          succeeded: false,
          message: 'An event type with this name already exists.',
          detail: 'CreateEventTypeAsync',
          errorValue: `EventType Name: ${name} already exists.`,
        })
      }
      const created = normalizeEventTypeFixture(payload)
      created.id = `event-type-${eventTypesStore.length + 1}`
      eventTypesStore.push(created)
      return mockHttpResponse(201, {
        succeeded: true,
        message: 'Event type created successfully.',
        data: created,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'PUT' &&
      /(?:\/api\/event-types|\/committee\/EventType)\/[^/]+$/i.test(url),
    handler: (url, _method, body) => {
      const id = url.match(/(?:event-types|EventType)\/([^/?]+)/i)?.[1]
      const index = eventTypesStore.findIndex((item) => item.id === id)
      if (index === -1)
        return mockHttpResponse(404, { succeeded: false, message: 'Event type not found.' })
      const payload = parseBody<EventTypeMutationPayload>(body)
      const name = String(payload.name ?? payload.eventTypeName ?? '').trim()
      if (!name)
        return mockHttpResponse(400, { succeeded: false, message: 'Event Type Name is required.' })
      if (
        eventTypesStore.some(
          (item, itemIndex) =>
            itemIndex !== index &&
            (item.name ?? item.eventTypeName).toLowerCase() === name.toLowerCase(),
        )
      ) {
        return mockHttpResponse(409, {
          succeeded: false,
          message: 'An event type with this name already exists.',
        })
      }
      const updated = normalizeEventTypeFixture(payload)
      updated.id = String(id)
      eventTypesStore[index] = updated
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event type updated successfully.',
        data: updated,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'DELETE' &&
      /(?:\/api\/event-types|\/committee\/EventType)\/[^/]+$/i.test(url),
    handler: (url) => {
      const id = url.match(/(?:event-types|EventType)\/([^/?]+)/i)?.[1]
      const index = eventTypesStore.findIndex((item) => item.id === id)
      if (index === -1)
        return mockHttpResponse(404, { succeeded: false, message: 'Event type not found.' })
      eventTypesStore.splice(index, 1)
      return mockHttpResponse(200, { succeeded: true, message: 'Event type deleted successfully.' })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'GET' && /\/committee\/[^/]+\/history\/?$/i.test(url),
    handler: (url) =>
      url.includes(`/committee/${MOCK_HISTORY_COMMITTEE_ID}/`)
        ? mockCommitteeHistoryResponse
        : mockEmptyHistoryResponse,
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/committee\/pagination/i.test(url),
    handler: () => mockCommitteeResponse,
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/authorization\/users\/pagination/i.test(url),
    handler: () => mockUserManagementResponse,
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/authorization\/users\/upload-csv\/?$/i.test(url),
    handler: async (_url, _method, data) => {
      const file = data instanceof FormData ? data.get('file') : null
      if (!(file instanceof Blob)) return mockHttpResponse(422, mockUserCsvUploadValidationError)
      const lines = (await readUploadFile(file)).split(/\r?\n/).filter((line) => line.trim())
      const headers = (lines[0] ?? '').split(',').map((header) => header.trim().toLowerCase())
      const emailIndex = headers.indexOf('email')
      const conflictingEmails = new Set(
        (mockUserManagementResponse.data ?? []).map((user) => user.email.toLowerCase()),
      )
      const conflictingRow = lines.slice(1).findIndex((line) => {
        const values = line.split(',').map((value) => value.trim())
        return conflictingEmails.has((values[emailIndex] ?? '').toLowerCase())
      })
      if (conflictingRow >= 0) {
        const values = lines[conflictingRow + 1]!.split(',').map((value) => value.trim())
        return mockHttpResponse(422, {
          message: mockUserCsvUploadValidationError.message,
          errors: [
            {
              row: conflictingRow + 2,
              column: 'Email',
              value: values[emailIndex] ?? '',
              reason: 'Email already exists in the database.',
            },
          ],
        })
      }
      return mockUserCsvUploadSuccess
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /^.*\/authorization\/users\/?$/i.test(url),
    handler: () => ({ succeeded: true, data: { id: 'user-imported' }, message: 'User saved.' }),
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'PUT' && /\/authorization\/users\/[^/]+$/i.test(url),
    // Shared by the profile page and user management
    handler: () => ({ succeeded: true, ...mockProfileUpdateSuccess }),
  },
  {
    pathMatcher: (url, method) =>
      (!method || method.toUpperCase() === 'GET') &&
      /\/authorization\/users\/[^/]+\/history\/?$/i.test(url),
    handler: (url) =>
      url.includes(`/users/${MOCK_HISTORY_USER_ID}/`)
        ? mockUserHistoryResponse
        : mockEmptyHistoryResponse,
  },
  {
    pathMatcher: (url, method) =>
      (!method || method.toUpperCase() === 'GET') &&
      /\/authorization\/roles\/[^/]+\/history\/?$/i.test(url),
    handler: (url) =>
      url.includes(`/Roles/${MOCK_HISTORY_ROLE_ID}/`)
        ? mockRoleHistoryResponse
        : mockEmptyHistoryResponse,
  },
  {
    // Matches PUT /authorization/Roles/{id} for the designated error role only; other roles fall through
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'PUT' &&
      new RegExp(`/authorization/roles/${MOCK_ROLE_UPDATE_ERROR_ID}/?$`, 'i').test(url),
    handler: () =>
      mockHttpResponse(mockRoleUpdateErrorResponse.status, mockRoleUpdateErrorResponse.data),
  },
  ...requestTypeRoutes,
  ...livePermissionRefreshRoutes,
  ...moduleMockRoutes,
  {
    pathMatcher: (url, method) =>
      (!method || method.toUpperCase() === 'GET') && /\/authorization\/users\/\w+/i.test(url),
    handler: () => mockProfileData,
  },
  ...dashboardRoutes,
  ...fundCollectionRoutes,
  ...fundGroupRoutes,
  {
    // Matches POST /authorization/forgot-password
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/authorization\/forgot-password/i.test(url),
    handler: () => mockForgotPasswordResponse,
  },
  {
    pathMatcher: (url, method) =>
      (!method || method.toUpperCase() === 'GET') &&
      /\/authorization\/verify-reset-token/i.test(url),
    handler: () => mockVerifyTokenResponse,
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/authorization\/reset-password/i.test(url),
    handler: () => mockResetPasswordResponse,
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/committee\/CommitteeList/i.test(url),
    handler: () => mockCommitteeList,
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/event\/pagination/i.test(url),
    handler: (_url, _method, body) => {
      const payload = (typeof body === 'string' ? JSON.parse(body) : body) as
        | {
            pagination?: { pageNumber?: number; pageSize?: number }
            filterMap?: Record<string, string>
          }
        | undefined
      const pageNumber = Number(payload?.pagination?.pageNumber ?? 1)
      const pageSize = Number(payload?.pagination?.pageSize ?? 10)
      const filterMap = payload?.filterMap ?? {}
      const search = String(filterMap.search ?? '')
        .trim()
        .toLowerCase()
      const status = String(filterMap.status ?? '').trim()
      const committeeId = String(filterMap.committeeId ?? '').trim()
      const filtered = mockEventList.filter((event) => {
        const matchesCommittee = !committeeId || event.committeeId === committeeId
        const matchesSearch =
          !search ||
          event.name.toLowerCase().includes(search) ||
          event.description.toLowerCase().includes(search) ||
          event.committeeId.toLowerCase().includes(search)
        const matchesStatus = !status || event.status === status
        return matchesCommittee && matchesSearch && matchesStatus
      })
      const start = (pageNumber - 1) * pageSize
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Events fetched successfully.',
        data: filtered.slice(start, start + pageSize),
        totalRecords: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / Math.max(pageSize, 1))),
        pageNumber,
        pageSize,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      isGet(method) && /\/event\/.+$/i.test(url) && !/(?:\/gallery|\/history)\/?$/i.test(url),
    handler: (url) => {
      const id = url.split('/').filter(Boolean).at(-1) ?? ''
      const event = mockEventList.find((item) => item.id === id)
      if (!event)
        return mockHttpResponse(404, { succeeded: false, message: 'Event not found.', data: null })
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event fetched successfully.',
        data: event,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/event\/activity/i.test(url),
    handler: (_url, _method, body) => {
      const payload = (typeof body === 'string' ? JSON.parse(body) : body) as Record<
        string,
        unknown
      >
      const name = String(payload?.name ?? '').trim()
      const committeeId = String(payload?.committeeId ?? '').trim()
      const status = String(payload?.status ?? '').trim()
      if (!name || !committeeId || !status)
        return mockHttpResponse(400, {
          succeeded: false,
          message: 'Event name, committee, and status are required.',
          data: null,
        })
      const committee = mockCommitteeList.find((item) => item.id === committeeId)
      if (committee && committee.isActive === false)
        return mockHttpResponse(409, {
          succeeded: false,
          message: 'Events cannot be created for an inactive committee.',
          errorValue: 'Events cannot be created for an inactive committee.',
          data: null,
        })
      const newEvent = {
        id: `evt-${Date.now()}`,
        name,
        description: String(payload?.description ?? ''),
        committeeId,
        eventTypeId: String(payload?.eventTypeId ?? 'event-type-1'),
        time: String(payload?.time ?? '09:00 AM'),
        venue: String(payload?.venue ?? 'Main Venue'),
        startDate: String(payload?.startDate ?? new Date().toISOString()),
        endDate: String(payload?.endDate ?? new Date().toISOString()),
        status: status as (typeof mockEventList)[number]['status'],
      }
      mockEventList.unshift(newEvent)
      return mockHttpResponse(201, {
        succeeded: true,
        message: 'Event created successfully.',
        data: newEvent,
      })
    },
  },
  {
    pathMatcher: (url, method) => method?.toUpperCase() === 'PUT' && /\/event\/.+$/i.test(url),
    handler: (url, _method, body) => {
      const payload = (typeof body === 'string' ? JSON.parse(body) : body) as Record<
        string,
        unknown
      >
      const id = url.split('/').filter(Boolean).at(-1) ?? ''
      const index = mockEventList.findIndex((event) => event.id === id)
      if (index === -1)
        return mockHttpResponse(404, { succeeded: false, message: 'Event not found.' })
      const updated = { ...mockEventList[index], ...payload, id }
      mockEventList[index] = updated
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event updated successfully.',
        data: updated,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'DELETE' &&
      /\/event\/.+$/i.test(url) &&
      !/\/gallery\/?$/i.test(url),
    handler: (url) => {
      const id = url.split('/').filter(Boolean).at(-1) ?? ''
      const index = mockEventList.findIndex((event) => event.id === id)
      if (index >= 0) mockEventList.splice(index, 1)
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event deleted successfully.',
        data: { id },
      })
    },
  },
  // Request Management: literal paths come first so ID routes cannot capture them
  {
    pathMatcher: (url, method) => isGet(method) && /\/default-flow/i.test(url),
    handler: () => toHttpResponse(getDefaultFlow()),
  },
  {
    pathMatcher: (url, method) => isGet(method) && /\/eligible-approvers/i.test(url),
    handler: (url) => toHttpResponse(searchEligibleApprovers(extractQueryParam(url, 'search'))),
  },
  {
    pathMatcher: (url, method) =>
      isPost(method) && /\/requests\/my-requests\/pagination/i.test(url),
    handler: (_url, _method, body) =>
      toHttpResponse(
        getMyRequestsPage(parseBody<ListQueryBody>(body), {
          ...mockRequester,
          hasApproveReject: false,
        }),
      ),
  },
  {
    pathMatcher: (url, method) => isPost(method) && /\/pending\/pagination/i.test(url),
    handler: (_url, _method, body) =>
      toHttpResponse(getPendingPage(parseBody<ListQueryBody>(body), resolveMockCaller())),
  },
  {
    pathMatcher: (url, method) => isPost(method) && /\/assigned\/pagination/i.test(url),
    handler: (_url, _method, body) =>
      toHttpResponse(getAssignedPage(parseBody<ListQueryBody>(body), resolveMockCaller())),
  },
  {
    pathMatcher: (url, method) => isPost(method) && /\/requests\/?$/i.test(url),
    handler: (_url, _method, body) =>
      toHttpResponse(
        createRequest(parseBody<CreateRequestApiPayload>(body), {
          ...mockRequester,
          hasApproveReject: false,
        }),
      ),
  },
  {
    pathMatcher: (url, method) => isGet(method) && /\/requests\/\d+\/?$/i.test(url),
    handler: (url) => {
      const id = Number(url.match(/\/requests\/(\d+)/i)?.[1])
      return toHttpResponse(getRequestDetails(id, resolveMockCaller()))
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'PUT' && /\/requests\/\d+\/?$/i.test(url),
    handler: (url, _method, body) => {
      const id = Number(url.match(/\/requests\/(\d+)/i)?.[1])
      const payload = parseBody<CreateRequestApiPayload>(body)
      return toHttpResponse(updateRequest(id, payload, resolveMockCaller()))
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'DELETE' && /\/requests\/\d+\/?$/i.test(url),
    handler: (url) => {
      const id = Number(url.match(/\/requests\/(\d+)/i)?.[1])
      return toHttpResponse(deleteRequest(id, resolveMockCaller()))
    },
  },
  {
    pathMatcher: (url, method) => isPost(method) && /\/\d+\/action\/?$/i.test(url),
    handler: (url, _method, body) => {
      const id = Number(url.match(/\/(\d+)\/action/i)?.[1])
      const payload = parseBody<ApprovalActionPayload>(body)
      return toHttpResponse(submitWorkflowAction(id, payload, resolveMockCaller()))
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/api\/committee\/EventType\/pagination\/?.*/i.test(url),
    handler: (_url, _method, body) => {
      const payload = parseBody<{ pagination?: { pageNumber?: number; pageSize?: number } }>(body)
      const pageSize = Math.max(1, payload.pagination?.pageSize ?? 10)
      const totalRecords = eventTypesStore.length
      const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize))
      const requestedPage = Math.max(1, payload.pagination?.pageNumber ?? 1)
      const pageNumber = Math.min(requestedPage, totalPages)
      const start = (pageNumber - 1) * pageSize

      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event types fetched successfully.',
        data: eventTypesStore.slice(start, start + pageSize),
        totalRecords,
        totalPages,
        pageNumber,
        pageSize,
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'GET' && /\/Event\/[^/]+\/gallery\/?$/i.test(url),
    handler: (url) => {
      const eventId = url.match(/\/Event\/([^/]+)\/gallery/i)?.[1] ?? ''
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event gallery fetched successfully.',
        data: getMockEventGallery(eventId),
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/Event\/[^/]+\/gallery(?:\/upload)?\/?$/i.test(url),
    handler: async (url, _method, body) => {
      const eventId = url.match(/\/Event\/([^/]+)\/gallery/i)?.[1] ?? ''
      const form = body instanceof FormData ? body : null
      const files = form
        ? form.getAll('files').filter((item): item is File => item instanceof File)
        : []
      if (!files.length) {
        return mockHttpResponse(422, {
          succeeded: false,
          message: 'Select at least one valid image.',
          data: null,
        })
      }
      const names = files.map((file) => file.name)
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Event gallery images uploaded successfully.',
        data: addMockEventGalleryImages(eventId, names),
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'DELETE' && /\/Event\/[^/]+\/gallery\/?$/i.test(url),
    handler: (url, _method, body) => {
      const eventId = url.match(/\/Event\/([^/]+)\/gallery/i)?.[1] ?? ''
      const payload = typeof body === 'string' ? JSON.parse(body) : body
      const imageIds = Array.isArray((payload as { imageIds?: unknown })?.imageIds)
        ? (payload as { imageIds: Array<string | number> }).imageIds
        : []
      if (!imageIds.length) {
        return mockHttpResponse(422, {
          succeeded: false,
          message: 'Select at least one image to delete.',
          data: null,
        })
      }
      return mockHttpResponse(200, {
        succeeded: true,
        message: 'Selected event images deleted successfully.',
        data: removeMockEventGalleryImages(eventId, imageIds),
      })
    },
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'GET' && /\/Event\/[^/]+\/history\/?$/i.test(url),
    handler: (url) => {
      const eventId = url.match(/\/Event\/([^/]+)\/history/i)?.[1] ?? ''
      return mockEventHistoryResponse(eventId)
    },
  },
  {
    pathMatcher: (url, method) =>
      isGet(method) && /\/authorization\/approvals\/requests\/approved-events\/?.*$/i.test(url),
    handler: () => getApprovedEventRequests(),
  },
  {
    pathMatcher: (url, method) =>
      method?.toUpperCase() === 'POST' && /\/authorization\/users\/bulk-delete\/?.*$/i.test(url),
    handler: (_url, _method, body) => {
      const payload = parseBody<{ userIds?: unknown }>(body)
      const userIds = Array.isArray(payload.userIds) ? payload.userIds.map((id) => String(id)) : []
      const hasInvalidId = userIds.length === 0 || userIds.some((id) => id.trim() === '')
      const hasProtectedId = userIds.some((id) => id.toLowerCase().includes('super-admin'))

      if (hasInvalidId || hasProtectedId) {
        return mockHttpResponse(422, mockBulkDeleteUsersValidationError)
      }

      const deletedUserIds = userIds
      return mockHttpResponse(200, {
        ...mockBulkDeleteUsersResponse,
        data: {
          deletedCount: deletedUserIds.length,
          deletedUserIds,
        },
      })
    },
  },
]

export function matchMockRoute(
  url?: string,
  method?: string,
  data?: unknown,
): unknown | Promise<unknown> | undefined {
  if (!url) return undefined
  const permissionsChanged = takeMockPermissionsChanged(url)
  if (permissionsChanged) return permissionsChanged
  for (const route of mockRoutes) {
    if (route.pathMatcher(url, method)) return route.handler(url, method, data)
  }
  return undefined
}
