import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { isAccessTokenExpired, reloadPermissionsOnStartup } from './permissionBootstrap'

const mocks = vi.hoisted(() => ({ sync: vi.fn(), post: vi.fn() }))

vi.mock('@/core/permissions/permissionSync', () => ({ syncPermissions: mocks.sync }))
vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>()
  return { ...actual, default: { ...actual.default, post: mocks.post } }
})

const jwt = (exp: number) => `h.${btoa(JSON.stringify({ exp }))}.s`
const nowSeconds = () => Math.floor(Date.now() / 1000)

describe('reloadPermissionsOnStartup', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mocks.sync.mockResolvedValue('new-token')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('reloads a restored session through /auth/permissions', async () => {
    useAuthStore().setTokens(jwt(nowSeconds() + 3600), 'refresh-token')

    await reloadPermissionsOnStartup()

    expect(mocks.sync).toHaveBeenCalledOnce()
    expect(mocks.post).not.toHaveBeenCalled()
  })

  it('does nothing without a signed-in session', async () => {
    await reloadPermissionsOnStartup()
    expect(mocks.sync).not.toHaveBeenCalled()
  })

  it('renews an expired access token before reloading', async () => {
    useAuthStore().setTokens(jwt(nowSeconds() - 60), 'refresh-token')
    mocks.post.mockResolvedValue({ data: { accessToken: 'renewed', refreshToken: 'refresh-2' } })

    await reloadPermissionsOnStartup()

    expect(mocks.post).toHaveBeenCalledWith(expect.stringMatching(/\/refresh-token$/), {
      refreshToken: 'refresh-token',
    })
    expect(useAuthStore().accessToken).toBe('renewed')
    expect(mocks.sync).toHaveBeenCalledOnce()
  })

  it('ends the session when the expired token cannot be renewed', async () => {
    useAuthStore().setTokens(jwt(nowSeconds() - 60), 'refresh-token')
    usePermissionStore().setPermissions([{ role: 'M', module: 'Events', permissions: ['READ'] }])
    mocks.post.mockRejectedValue(new Error('401'))

    await reloadPermissionsOnStartup()

    expect(useAuthStore().accessToken).toBeNull()
    expect(usePermissionStore().userPermissions).toEqual([])
    expect(mocks.sync).not.toHaveBeenCalled()
  })

  it('keeps the persisted grants when the reload fails', async () => {
    useAuthStore().setTokens('opaque-token', 'refresh-token')
    usePermissionStore().setPermissions([{ role: 'M', module: 'Events', permissions: ['READ'] }])
    mocks.sync.mockRejectedValue(new Error('500'))

    await expect(reloadPermissionsOnStartup()).resolves.toBeUndefined()

    expect(usePermissionStore().userPermissions).toHaveLength(1)
  })
})

describe('isAccessTokenExpired', () => {
  it('reads the exp claim and treats unreadable tokens as valid', () => {
    expect(isAccessTokenExpired(jwt(nowSeconds() - 1))).toBe(true)
    expect(isAccessTokenExpired(jwt(nowSeconds() + 3600))).toBe(false)
    expect(isAccessTokenExpired('not-a-jwt')).toBe(false)
  })
})
