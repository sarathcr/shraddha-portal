import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import axios from 'axios'
import { setupMockInterceptor } from '@/api/mockInterceptor'
import { useAuthStore } from '@/core/auth/authStore'
import { SECURITY_API_BASE_URL } from '@/api/apiConfig'
import { isPermissionsChangedError } from '@/core/permissions/permissionsChanged'

interface CustomRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  /** Set on the first stale-permission signal; a second one on the same request is rejected. */
  _permissionRetry?: boolean
}

const bearerOf = (request: CustomRequestConfig): string | null => {
  const header = request.headers?.Authorization
  return typeof header === 'string' ? header.replace(/^Bearer\s+/i, '') || null : null
}

type PermissionSyncModule = typeof import('@/core/permissions/permissionSync')
let permissionSyncModule: Promise<PermissionSyncModule> | null = null

/** Imported lazily to avoid the permissionStore → httpClient → interceptors cycle. */
const loadPermissionSync = (): Promise<PermissionSyncModule> =>
  (permissionSyncModule ??= import('@/core/permissions/permissionSync'))

/**
 * Refreshes the session's permissions after a `403` / `PERMISSIONS_CHANGED` and retries the
 * request once with the new token. A failed refresh rejects with the request's original error.
 */
async function retryAfterPermissionSync(
  instance: AxiosInstance,
  request: CustomRequestConfig,
  error: unknown,
): Promise<unknown> {
  request._permissionRetry = true
  try {
    const { resolveTokenAfterStaleSignal } = await loadPermissionSync()
    const token = await resolveTokenAfterStaleSignal(bearerOf(request))
    request.headers.Authorization = `Bearer ${token}`
  } catch {
    return Promise.reject(error)
  }
  return instance(request)
}

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null): void => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

/** Clears the session and opens `/login`. */
async function endSession(authStore: ReturnType<typeof useAuthStore> | null): Promise<void> {
  const { usePermissionStore } = await import('@/core/permissions/permissionStore')
  const { default: router } = await import('@/core/router')
  authStore?.clearTokens()
  usePermissionStore().clearPermissions()
  await router.push('/login')
}

/** The existing `401` flow: one shared refresh-token call, then each request retried once. */
async function retryAfterTokenRefresh(
  instance: AxiosInstance,
  originalRequest: CustomRequestConfig,
  authStore: ReturnType<typeof useAuthStore> | null,
  error: unknown,
): Promise<unknown> {
  if (!authStore || !authStore.refreshToken) {
    try {
      await endSession(authStore)
    } catch {
      // Pinia / router not available in isolated test contexts
    }
    return Promise.reject(error)
  }

  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      failedQueue.push({ resolve, reject })
    })
      .then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return instance(originalRequest)
      })
      .catch((err) => Promise.reject(err))
  }

  originalRequest._retry = true
  isRefreshing = true

  try {
    const refreshResponse = await axios.post(`${SECURITY_API_BASE_URL}/refresh-token`, {
      refreshToken: authStore.refreshToken,
    })

    const newAccessToken: string = refreshResponse.data.accessToken
    const newRefreshToken: string = refreshResponse.data.refreshToken

    authStore.setTokens(newAccessToken, newRefreshToken)
    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
    processQueue(null, newAccessToken)

    return instance(originalRequest)
  } catch (refreshError) {
    processQueue(refreshError, null)
    await endSession(authStore)
    return Promise.reject(refreshError)
  } finally {
    isRefreshing = false
  }
}

export const setupInterceptors = (instance: AxiosInstance): void => {
  setupMockInterceptor(instance)

  // Request interceptor → attach token
  instance.interceptors.request.use(
    (config) => {
      try {
        const authStore = useAuthStore()
        if (authStore.accessToken) {
          config.headers.Authorization = `Bearer ${authStore.accessToken}`
        }
      } catch {
        // Pinia not active in isolated test contexts
      }
      return config
    },
    (error) => Promise.reject(error),
  )

  // Response interceptor → refresh token
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      let authStore: ReturnType<typeof useAuthStore> | null = null
      try {
        authStore = useAuthStore()
      } catch {
        // Pinia not active in isolated test contexts
      }
      const originalRequest = error.config as CustomRequestConfig | undefined

      if (
        originalRequest &&
        !originalRequest._permissionRetry &&
        isPermissionsChangedError(error)
      ) {
        return retryAfterPermissionSync(instance, originalRequest, error)
      }

      if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
        return retryAfterTokenRefresh(instance, originalRequest, authStore, error)
      }

      return Promise.reject(error)
    },
  )
}
