import type { MockRoute } from './mockRegistry'
import { mockHttpResponse, type MockHttpResponse } from './mockHttpResponse'
import {
  mockLivePermissionsResponse,
  mockPermissionsChangedError,
  mockUpdatedMenuResponse,
} from './fixtures/livePermissionRefresh.fixture'

const REFRESH_URL = /\/authorization\/auth\/permissions\/?(?:\?|$)/i
const MENU_URL = /\/(?:authorization\/)?menu\/?(?:\?|$)/i
const MODULES_URL = /\/authorization\/modules\/?(?:\?|$)/i

const isGet = (method?: string): boolean => (method ?? 'GET').toUpperCase() === 'GET'

let armedPattern: RegExp | null = null
let serveUpdatedMenu = false

/**
 * Mock-only switch: the next request whose URL matches `pattern` returns the `403` / `4031`
 * stale-permission body once, and `/menu` serves the updated grants from then on.
 * The refresh flow's own `/auth/permissions`, `/menu` and `/modules` calls never trip it.
 */
export function armMockPermissionsChanged(pattern: RegExp = /./): void {
  armedPattern = pattern
}

/** Restore the default mock behavior (switch disarmed, `/menu` back to its profile fixture). */
export function resetMockPermissionRefresh(): void {
  armedPattern = null
  serveUpdatedMenu = false
}

const isRefreshFlowUrl = (url: string): boolean =>
  REFRESH_URL.test(url) || MENU_URL.test(url) || MODULES_URL.test(url)

/** Returns the one-shot `4031` response when the switch is armed for this URL. */
export function takeMockPermissionsChanged(url: string): MockHttpResponse | undefined {
  if (!armedPattern || isRefreshFlowUrl(url) || !armedPattern.test(url)) return undefined
  armedPattern = null
  serveUpdatedMenu = true
  return mockHttpResponse(403, { ...mockPermissionsChangedError })
}

/** Placed before the default `/menu` route so the updated grants win once the switch fired. */
export const livePermissionRefreshRoutes: MockRoute[] = [
  {
    pathMatcher: (url, method) => isGet(method) && REFRESH_URL.test(url),
    handler: () => mockHttpResponse(200, { ...mockLivePermissionsResponse }),
  },
  {
    pathMatcher: (url, method) => serveUpdatedMenu && isGet(method) && MENU_URL.test(url),
    handler: () => mockHttpResponse(200, mockUpdatedMenuResponse),
  },
]

if (import.meta.env.DEV && typeof window !== 'undefined') {
  // Lets developers try the flow from the console: `__mockPermissions.arm(/event/)`
  ;(window as unknown as Record<string, unknown>).__mockPermissions = {
    arm: armMockPermissionsChanged,
    reset: resetMockPermissionRefresh,
  }
}
