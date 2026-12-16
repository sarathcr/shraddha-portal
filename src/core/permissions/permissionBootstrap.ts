import axios from 'axios'
import { SECURITY_API_BASE_URL } from '@/api/apiConfig'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { syncPermissions } from '@/core/permissions/permissionSync'

/** Seconds of clock skew allowed before a token counts as expired. */
const EXPIRY_SKEW_SECONDS = 30

/** True when the JWT's `exp` claim has passed; a token that cannot be read counts as valid. */
export function isAccessTokenExpired(token: string, nowMs = Date.now()): boolean {
  try {
    const payload = token.split('.')[1]
    if (!payload) return false
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const { exp } = JSON.parse(json) as { exp?: unknown }
    return typeof exp === 'number' && exp - EXPIRY_SKEW_SECONDS <= nowMs / 1000
  } catch {
    return false
  }
}

/** Renews an expired access token with the refresh token. Returns false if the session ended. */
async function ensureFreshAccessToken(): Promise<boolean> {
  const authStore = useAuthStore()
  if (!authStore.accessToken || !isAccessTokenExpired(authStore.accessToken)) return true
  try {
    if (!authStore.refreshToken) throw new Error('No refresh token.')
    const { data } = await axios.post(`${SECURITY_API_BASE_URL}/refresh-token`, {
      refreshToken: authStore.refreshToken,
    })
    authStore.setTokens(data.accessToken, data.refreshToken)
    return true
  } catch {
    // Same as the interceptor's failed refresh; the route guard then opens /login
    authStore.clearTokens()
    usePermissionStore().clearPermissions()
    return false
  }
}

/**
 * Reloads a restored session's grants from `/auth/permissions` when the page loads.
 * The persisted store can be stale: a module granted after sign-in never causes a
 * `403 PERMISSIONS_CHANGED`, so without this the sidebar and route guard keep the old grants
 * until the next sign-in. If the reload fails the persisted grants are kept; a `401` from
 * `/auth/permissions` ends the session. Run it before the router is installed.
 */
export async function reloadPermissionsOnStartup(): Promise<void> {
  if (!useAuthStore().accessToken) return
  if (!(await ensureFreshAccessToken())) return
  try {
    await syncPermissions()
  } catch (error) {
    console.warn('Unable to reload permissions on startup:', error)
  }
}
