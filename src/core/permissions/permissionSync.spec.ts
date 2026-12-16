import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import {
  mockLivePermissionsResponse,
  mockUpdatedMenuResponse,
} from '@/mocks/fixtures/livePermissionRefresh.fixture'
import { mockModules } from '@/mocks/fixtures/modules.fixture'
import {
  PermissionSyncError,
  resolveTokenAfterStaleSignal,
  syncPermissions,
} from './permissionSync'

const mocks = vi.hoisted(() => ({
  refreshGet: vi.fn(),
  storeGet: vi.fn(),
  push: vi.fn(),
  enforce: vi.fn(),
}))

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>()
  return {
    ...actual,
    default: { ...actual.default, create: () => ({ get: mocks.refreshGet }) },
  }
})
vi.mock('@/api/mockInterceptor', () => ({ setupMockInterceptor: vi.fn() }))
vi.mock('@/api/httpClient', () => ({ createApi: () => ({ get: mocks.storeGet }) }))
vi.mock('@/core/router', () => ({
  default: { push: mocks.push },
  enforceCurrentRouteAccess: mocks.enforce,
}))

const httpError = (status: number) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  })

/** Resolves the next `/auth/permissions` call only when the test says so. */
const deferRefresh = () => {
  let release: () => void = () => {}
  mocks.refreshGet.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = () => resolve({ data: mockLivePermissionsResponse })
      }),
  )
  return () => release()
}

describe('permissionSync', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mocks.refreshGet.mockResolvedValue({ data: mockLivePermissionsResponse })
    mocks.storeGet.mockImplementation((url: string) => {
      const auth = useAuthStore()
      // `/menu` must already see the refreshed token
      if (url === '/menu') {
        return auth.accessToken === mockLivePermissionsResponse.accessToken
          ? Promise.resolve({ data: mockUpdatedMenuResponse })
          : Promise.reject(httpError(403))
      }
      return Promise.resolve({ data: { data: mockModules } })
    })
    useAuthStore().setTokens('jwt-v1', 'refresh-1')
    usePermissionStore().setAvailableModules(mockModules)
    usePermissionStore().setPermissions([
      { role: 'Old', moduleId: '13', module: 'Fund Groups', permissions: ['READ'] },
    ])
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('stores the new access token, keeps the refresh token and reloads the grants', async () => {
    await expect(syncPermissions()).resolves.toBe(mockLivePermissionsResponse.accessToken)

    const auth = useAuthStore()
    const permissions = usePermissionStore()
    expect(mocks.refreshGet).toHaveBeenCalledWith('/auth/permissions', {
      headers: { Authorization: 'Bearer jwt-v1' },
    })
    expect(auth.accessToken).toBe(mockLivePermissionsResponse.accessToken)
    expect(auth.refreshToken).toBe('refresh-1')
    expect(permissions.userRoles).toEqual(['Member'])
    expect(permissions.userPermissions.map((p) => p.module)).toEqual([
      'Dashboard',
      'Events',
      'Committee',
      'Fund Collection',
    ])
    expect(mocks.enforce).toHaveBeenCalledTimes(1)
    // Grants come from the /auth/permissions body; only the module catalog is reloaded
    expect(mocks.storeGet.mock.calls.map(([url]) => url)).toEqual(['/modules'])
  })

  it('makes one /auth/permissions call for three concurrent stale responses', async () => {
    const release = deferRefresh()
    const waiting = [
      resolveTokenAfterStaleSignal('jwt-v1'),
      resolveTokenAfterStaleSignal('jwt-v1'),
      resolveTokenAfterStaleSignal('jwt-v1'),
    ]
    release()

    await expect(Promise.all(waiting)).resolves.toEqual(
      Array(3).fill(mockLivePermissionsResponse.accessToken),
    )
    expect(mocks.refreshGet).toHaveBeenCalledTimes(1)
  })

  it('reuses a token another refresh or tab already stored, without calling the backend', async () => {
    useAuthStore().setAccessToken('jwt-v2')
    await expect(resolveTokenAfterStaleSignal('jwt-v1')).resolves.toBe('jwt-v2')
    expect(mocks.refreshGet).not.toHaveBeenCalled()
  })

  it('rejects a request that is stale even under the token the running refresh issued', async () => {
    const release = deferRefresh()
    const running = syncPermissions()
    await vi.waitFor(() => expect(mocks.refreshGet).toHaveBeenCalled())
    // Hold the grant reload so the refresh is still in flight with the new token stored
    let finishModules: () => void = () => {}
    mocks.storeGet.mockImplementationOnce(
      () =>
        new Promise((resolve) => (finishModules = () => resolve({ data: { data: mockModules } }))),
    )
    release()
    await vi.waitFor(() => expect(useAuthStore().accessToken).toBe('fixture-access-permission-v3'))

    await expect(
      resolveTokenAfterStaleSignal(mockLivePermissionsResponse.accessToken),
    ).rejects.toBeInstanceOf(PermissionSyncError)
    finishModules()
    await running
  })

  it('ends the session through the logout path when /auth/permissions returns 401', async () => {
    mocks.refreshGet.mockRejectedValueOnce(httpError(401))

    await expect(syncPermissions()).rejects.toMatchObject({ response: { status: 401 } })

    expect(useAuthStore().accessToken).toBeNull()
    expect(useAuthStore().refreshToken).toBeNull()
    expect(usePermissionStore().userPermissions).toEqual([])
    expect(mocks.push).toHaveBeenCalledWith('/login')
  })

  it.each([
    ['a 500', () => httpError(500)],
    ['a network error', () => new AxiosError('Network Error', AxiosError.ERR_NETWORK)],
  ])('keeps the session, token and grants after %s', async (_label, makeError) => {
    mocks.refreshGet.mockRejectedValueOnce(makeError())
    const previousGrants = usePermissionStore().userPermissions

    await expect(syncPermissions()).rejects.toBeDefined()

    expect(useAuthStore().accessToken).toBe('jwt-v1')
    expect(usePermissionStore().userPermissions).toEqual(previousGrants)
    expect(mocks.push).not.toHaveBeenCalled()
    expect(mocks.enforce).not.toHaveBeenCalled()
  })

  it('keeps the new token but the previous grants when the grant reload fails', async () => {
    mocks.storeGet.mockRejectedValue(httpError(500))
    const previousGrants = usePermissionStore().userPermissions

    await expect(syncPermissions()).rejects.toBeInstanceOf(PermissionSyncError)

    expect(useAuthStore().accessToken).toBe(mockLivePermissionsResponse.accessToken)
    expect(usePermissionStore().userPermissions).toEqual(previousGrants)
    expect(mocks.enforce).not.toHaveBeenCalled()
  })

  it('accepts the DTO wrapped in a data envelope and rejects a body without a token', async () => {
    mocks.refreshGet.mockResolvedValueOnce({ data: { data: mockLivePermissionsResponse } })
    await expect(syncPermissions()).resolves.toBe(mockLivePermissionsResponse.accessToken)

    mocks.refreshGet.mockResolvedValueOnce({ data: { roles: [] } })
    await expect(syncPermissions()).rejects.toBeInstanceOf(PermissionSyncError)
  })

  it('does not call the backend without a signed-in session', async () => {
    useAuthStore().clearTokens()
    await expect(syncPermissions()).rejects.toBeInstanceOf(PermissionSyncError)
    expect(mocks.refreshGet).not.toHaveBeenCalled()
  })
})
