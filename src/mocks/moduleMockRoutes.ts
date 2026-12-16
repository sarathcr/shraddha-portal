import type { MockRoute } from './mockRegistry'
import { mockEmptyHistoryResponse } from './fixtures/history.fixture'
import {
  frontendAccessControlProfileFromEmail,
  frontendAccessControlFixtures,
  mockLoginResponseForProfile,
  mockMenuResponseForProfile,
  type FrontendAccessControlProfile,
} from './fixtures/frontendAccessControl.fixture'
import { mockHttpResponse } from './mockHttpResponse'
import {
  mockModuleDeleteResponse,
  mockModuleMutationResponse,
  mockModulesResponse,
} from './fixtures/modules.fixture'

const parseBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body
  try {
    return JSON.parse(body) as unknown
  } catch {
    return body
  }
}

const is = (method: string | undefined, expected: string): boolean =>
  (method ?? 'GET').toUpperCase() === expected

const mutation =
  (message: string): MockRoute['handler'] =>
  (_url, _method, body) =>
    mockModuleMutationResponse(parseBody(body), message)

/** `/authorization/modules` routes. History comes first so the list matcher cannot capture it. */
export const moduleMockRoutes: MockRoute[] = [
  {
    pathMatcher: (url, method) => is(method, 'POST') && /\/authorization\/login\/?$/i.test(url),
    handler: (_url, _method, body) => {
      const credentials = parseBody(body) as { email?: string } | null
      const profile = frontendAccessControlProfileFromEmail(String(credentials?.email ?? ''))
      return mockHttpResponse(200, mockLoginResponseForProfile(profile))
    },
  },
  {
    pathMatcher: (url, method) =>
      is(method, 'GET') && /\/(?:authorization\/)?menu\/?(?:\?|$)/i.test(url),
    handler: (url) => {
      const profileMatch = /[?&]profile=([\w-]+)/i.exec(url)
      const requestedProfile = profileMatch?.[1] as FrontendAccessControlProfile | undefined
      const profile =
        requestedProfile && requestedProfile in frontendAccessControlFixtures
          ? requestedProfile
          : 'fullAccess'
      return mockHttpResponse(200, mockMenuResponseForProfile(profile))
    },
  },
  {
    pathMatcher: (url, method) =>
      is(method, 'GET') && /\/authorization\/modules\/(?:[^/?]+\/)?history\/?(?:\?|$)/i.test(url),
    handler: () => mockEmptyHistoryResponse,
  },
  {
    pathMatcher: (url, method) =>
      is(method, 'GET') && /\/authorization\/modules\/?(?:\?|$)/i.test(url),
    handler: () => mockModulesResponse,
  },
  {
    pathMatcher: (url, method) => is(method, 'POST') && /\/authorization\/modules\/?$/i.test(url),
    handler: mutation('Module created successfully.'),
  },
  {
    pathMatcher: (url, method) =>
      is(method, 'PUT') && /\/authorization\/modules\/[^/]+\/status\/?$/i.test(url),
    handler: mutation('Module status updated successfully.'),
  },
  {
    pathMatcher: (url, method) =>
      is(method, 'PUT') && /\/authorization\/modules\/[^/]+\/?$/i.test(url),
    handler: mutation('Module updated successfully.'),
  },
  {
    pathMatcher: (url, method) =>
      is(method, 'DELETE') && /\/authorization\/modules\/[^/]+\/?$/i.test(url),
    handler: () => mockModuleDeleteResponse,
  },
]
