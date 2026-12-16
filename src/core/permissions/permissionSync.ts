import axios, { isAxiosError, type AxiosInstance } from 'axios'
import { SECURITY_API_BASE_URL } from '@/api/apiConfig'
import { setupMockInterceptor } from '@/api/mockInterceptor'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import router, { enforceCurrentRouteAccess } from '@/core/router'
import type { LivePermissionsDto } from '@/core/permissions/types/livePermissions.types'

/** A refresh that must not lead to a retry; callers reject with the original request's error. */
export class PermissionSyncError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PermissionSyncError'
  }
}

let client: AxiosInstance | null = null
let inFlight: Promise<string> | null = null
/** The token the running refresh stored; a stale signal for it means it is stale again. */
let issuedToken: string | null = null

/**
 * `/auth/permissions` is exempt from the stale check and must not go through the shared
 * interceptors: a `401` here ends the session instead of starting the refresh-token flow.
 */
const getClient = (): AxiosInstance => {
  if (!client) {
    client = axios.create({ baseURL: SECURITY_API_BASE_URL })
    setupMockInterceptor(client)
  }
  return client
}

const isLivePermissionsDto = (value: unknown): value is LivePermissionsDto =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as LivePermissionsDto).accessToken === 'string' &&
  (value as LivePermissionsDto).accessToken.length > 0

const unwrapDto = (body: unknown): LivePermissionsDto | null => {
  if (isLivePermissionsDto(body)) return body
  const inner = (body as { data?: unknown } | null)?.data
  return isLivePermissionsDto(inner) ? inner : null
}

/** The existing logout path used when the `401` token refresh fails. */
async function endSession(): Promise<void> {
  useAuthStore().clearTokens()
  usePermissionStore().clearPermissions()
  await router.push('/login')
}

async function fetchLivePermissions(accessToken: string): Promise<LivePermissionsDto> {
  try {
    const { data } = await getClient().get<unknown>('/auth/permissions', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const dto = unwrapDto(data)
    if (!dto) throw new PermissionSyncError('The permission refresh returned no access token.')
    return dto
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) await endSession()
    throw error
  }
}

async function runSync(): Promise<string> {
  const authStore = useAuthStore()
  if (!authStore.accessToken) throw new PermissionSyncError('No signed-in session to refresh.')

  const dto = await fetchLivePermissions(authStore.accessToken)
  // Stored before the grant reload, or `/menu` itself would be rejected as stale
  issuedToken = dto.accessToken
  authStore.setAccessToken(dto.accessToken)

  // Grants come from the `/auth/permissions` body itself; only the module catalog is reloaded
  const applied = await usePermissionStore().applyLivePermissions(dto)
  if (!applied) throw new PermissionSyncError('Unable to reload the refreshed permissions.')

  enforceCurrentRouteAccess()
  return dto.accessToken
}

/**
 * Fetches fresh permissions and a new access token, then reloads the session's grants.
 * Concurrent callers share one refresh. Resolves with the new access token.
 */
export function syncPermissions(): Promise<string> {
  if (!inFlight) {
    inFlight = runSync().finally(() => {
      inFlight = null
      issuedToken = null
    })
  }
  return inFlight
}

/**
 * The token a request that got the stale-permission signal should be retried with.
 * Joins a running refresh, reuses a token another refresh (or tab) already stored, or starts one.
 * Rejects when the request is stale even under the token the running refresh issued.
 */
export async function resolveTokenAfterStaleSignal(sentToken: string | null): Promise<string> {
  if (inFlight) {
    if (sentToken && sentToken === issuedToken) {
      throw new PermissionSyncError('Permissions changed again during the refresh.')
    }
    return inFlight
  }
  const currentToken = useAuthStore().accessToken
  if (sentToken && currentToken && sentToken !== currentToken) return currentToken
  return syncPermissions()
}
