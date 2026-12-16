import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import {
  handleSessionStorageEvent,
  resetPermissionTabSync,
  setupPermissionTabSync,
} from './permissionTabSync'

const mocks = vi.hoisted(() => ({ enforce: vi.fn(), apiGet: vi.fn() }))

vi.mock('@/core/router', () => ({ enforceCurrentRouteAccess: mocks.enforce }))
vi.mock('@/api/httpClient', () => ({ createApi: () => ({ get: mocks.apiGet }) }))

const grant = { role: 'Member', moduleId: '3', module: 'Events', permissions: ['READ'] }

/** Simulates another tab writing a persisted store, then the browser's `storage` event. */
const writeFromOtherTab = (key: string, value: unknown): void => {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new StorageEvent('storage', { key }))
}

describe('permission tab sync', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    const pinia = createPinia()
    pinia.use(piniaPluginPersistedstate)
    // Pinia applies plugins once it is installed in an app
    createApp({}).use(pinia)
    setActivePinia(pinia)
    useAuthStore().setTokens('jwt-v1', 'refresh-1')
    usePermissionStore().setPermissions([{ ...grant, permissions: ['READ', 'DELETE'] }])
    setupPermissionTabSync()
  })

  afterEach(() => resetPermissionTabSync())

  it('applies the token and grants another tab refreshed, without calling the backend', () => {
    writeFromOtherTab('auth', { accessToken: 'jwt-v2', refreshToken: 'refresh-1', user: null })
    writeFromOtherTab('permission', {
      userPermissions: [grant],
      userRoles: ['Member'],
      availableModules: [],
    })

    expect(useAuthStore().accessToken).toBe('jwt-v2')
    expect(usePermissionStore().userPermissions).toEqual([grant])
    expect(usePermissionStore().userRoles).toEqual(['Member'])
    expect(mocks.enforce).toHaveBeenCalledTimes(2)
    expect(mocks.apiGet).not.toHaveBeenCalled()
  })

  it('clears this tab’s session when another tab logs out', () => {
    writeFromOtherTab('auth', { accessToken: null, refreshToken: null, user: null })
    writeFromOtherTab('permission', { userPermissions: [], userRoles: [], availableModules: [] })

    expect(useAuthStore().accessToken).toBeNull()
    expect(usePermissionStore().userPermissions).toEqual([])
    expect(mocks.enforce).toHaveBeenCalled()
  })

  it('ignores unrelated storage keys', () => {
    writeFromOtherTab('sidebar', { visible: false })

    expect(useAuthStore().accessToken).toBe('jwt-v1')
    expect(mocks.enforce).not.toHaveBeenCalled()
  })

  it('re-reads the session when another tab clears all storage', () => {
    localStorage.clear()
    handleSessionStorageEvent({ key: null })

    expect(mocks.enforce).toHaveBeenCalledTimes(1)
  })

  it('installs the listener only once', () => {
    setupPermissionTabSync()
    writeFromOtherTab('auth', { accessToken: 'jwt-v2', refreshToken: 'refresh-1', user: null })

    expect(mocks.enforce).toHaveBeenCalledTimes(1)
  })
})
