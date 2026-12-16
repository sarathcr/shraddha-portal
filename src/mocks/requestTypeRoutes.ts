import {
  createRequestType,
  deleteRequestType,
  getRequestTypesPage,
  setRequestTypeStatus,
  updateRequestType,
  type MockResult,
} from './fixtures/requestType.fixture'
import type { RequestTypePayload } from '@/modules/request-types/types/requestType.types'
import {
  MOCK_HISTORY_REQUEST_TYPE_ID,
  mockEmptyHistoryResponse,
  mockRequestTypeHistoryResponse,
} from './fixtures/history.fixture'
import type { MockRoute } from './mockRegistry'

const RT = '\\/request-types'
const is = (method: string | undefined, want: string): boolean => method?.toUpperCase() === want

const parse = <T>(body: unknown): T => (typeof body === 'string' ? JSON.parse(body) : body) as T

const res = (r: MockResult): unknown => ({
  __mockHttpResponse: true,
  status: r.status,
  data: r.data,
})
const idOf = (url: string): number => Number(url.match(/request-types\/([^/?]+)/i)?.[1])

// Registered before the generic approvals routes so /request-types/* is never captured by them.
export const requestTypeRoutes: MockRoute[] = [
  {
    // GET /request-types/{id}/history; history is mocked for MOCK_HISTORY_REQUEST_TYPE_ID, empty otherwise
    pathMatcher: (url, m) => is(m, 'GET') && new RegExp(`${RT}/[^/]+/history/?$`, 'i').test(url),
    handler: (url) =>
      String(idOf(url)) === MOCK_HISTORY_REQUEST_TYPE_ID
        ? mockRequestTypeHistoryResponse
        : mockEmptyHistoryResponse,
  },
  {
    pathMatcher: (url, m) => is(m, 'POST') && new RegExp(`${RT}/pagination/?$`, 'i').test(url),
    handler: (_u, _m, body) => res(getRequestTypesPage(parse(body))),
  },
  {
    pathMatcher: (url, m) => is(m, 'POST') && new RegExp(`${RT}/?$`, 'i').test(url),
    handler: (_u, _m, body) => res(createRequestType(parse<RequestTypePayload>(body))),
  },
  {
    pathMatcher: (url, m) => is(m, 'PUT') && new RegExp(`${RT}/[^/]+/status/?$`, 'i').test(url),
    handler: (url, _m, body) =>
      res(setRequestTypeStatus(idOf(url), parse<{ isActive: boolean }>(body).isActive)),
  },
  {
    pathMatcher: (url, m) => is(m, 'PUT') && new RegExp(`${RT}/[^/]+/?$`, 'i').test(url),
    handler: (url, _m, body) => res(updateRequestType(idOf(url), parse<RequestTypePayload>(body))),
  },
  {
    pathMatcher: (url, m) => is(m, 'DELETE') && new RegExp(`${RT}/[^/]+/?$`, 'i').test(url),
    handler: (url) => res(deleteRequestType(idOf(url))),
  },
]
