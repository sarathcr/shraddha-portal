import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useLogin } from './useLogin'
import * as loginService from '@/modules/auth/services/loginService'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { useLoaderStore } from '@/core/loader/loaderStore'

const pushMock = vi.fn()
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>()
  return {
    ...actual,
    useRouter: () => ({
      push: pushMock,
    }),
  }
})

const toastAddMock = vi.fn()
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({
    add: toastAddMock,
  }),
}))

describe('useLogin Composable', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    // Reduced motion skips the sign-in loader's minimum hold, keeping these tests instant
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the global sign-in loader while signing in and hides it afterwards', async () => {
    const loader = useLoaderStore()
    const permStore = usePermissionStore()
    let loaderDuringLogin: unknown = null

    vi.spyOn(loginService, 'loginApi').mockImplementation(async () => {
      loaderDuringLogin = loader.globalLoader
      return { accessToken: 't', refreshToken: 'r', userPermissions: [] }
    })
    vi.spyOn(permStore, 'fetchAvailableModules').mockResolvedValue([])

    await useLogin().handleLogin({ email: 'admin@shraddha.com', password: 'password' })

    expect(loaderDuringLogin).toMatchObject({ title: 'Signing you in', icon: 'pi pi-sign-in' })
    expect(loader.globalLoader).toBeNull()
  })

  it('hides the global loader when login fails', async () => {
    vi.spyOn(loginService, 'loginApi').mockRejectedValue(new Error('401'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await useLogin().handleLogin({ email: 'bad@shraddha.com', password: 'wrong' })

    expect(useLoaderStore().globalLoader).toBeNull()
    expect(toastAddMock).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
  })

  it('handles successful login and redirects to dashboard', async () => {
    const authStore = useAuthStore()
    const permStore = usePermissionStore()

    vi.spyOn(loginService, 'loginApi').mockResolvedValue({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      userPermissions: [
        {
          role: 'Admin',
          module: 'Dashboard',
          permissions: ['READ', 'CREATE'],
        },
      ],
    })
    vi.spyOn(permStore, 'fetchAvailableModules').mockResolvedValue([])

    const { handleLogin, isLoading } = useLogin()
    expect(isLoading.value).toBe(false)

    await handleLogin({ email: 'admin@shraddha.com', password: 'password' })

    expect(authStore.accessToken).toBe('test-token')
    expect(permStore.userPermissions).toHaveLength(1)
    expect(pushMock).toHaveBeenCalledWith('/dashboard')
    expect(toastAddMock).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }))
    expect(isLoading.value).toBe(false)
  })

  it('handles login failure gracefully', async () => {
    vi.spyOn(loginService, 'loginApi').mockRejectedValue({
      response: { data: { message: 'Bad credentials' } },
    })

    const { handleLogin, isLoading } = useLogin()

    await handleLogin({ email: 'admin@shraddha.com', password: 'wrong' })

    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'Bad credentials',
      }),
    )
    expect(isLoading.value).toBe(false)
  })

  it('stores user profile and avatar in authStore upon login', async () => {
    const authStore = useAuthStore()
    const permStore = usePermissionStore()

    vi.spyOn(loginService, 'loginApi').mockResolvedValue({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      avatarUrl: '/uploads/avatars/my-avatar.png',
      name: 'System Administrator',
      email: 'admin@shraddha.com',
      userPermissions: [],
    })
    vi.spyOn(permStore, 'fetchAvailableModules').mockResolvedValue([])

    const { handleLogin } = useLogin()
    await handleLogin({ email: 'admin@shraddha.com', password: 'password' })

    expect(authStore.user?.avatarUrl).toContain('/uploads/avatars/my-avatar.png')
    expect(authStore.user?.name).toBe('System Administrator')
    expect(authStore.user?.email).toBe('admin@shraddha.com')
  })

  it('calls fetchUserPermissions if response lacks userPermissions array', async () => {
    const permStore = usePermissionStore()
    const fetchPermsSpy = vi.spyOn(permStore, 'fetchUserPermissions').mockResolvedValue()
    vi.spyOn(permStore, 'fetchAvailableModules').mockResolvedValue([])

    vi.spyOn(loginService, 'loginApi').mockResolvedValue({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      avatarUrl: null,
      name: 'System Admin',
      email: 'admin@shraddha.com',
    } as unknown as Awaited<ReturnType<typeof loginService.loginApi>>)

    const { handleLogin } = useLogin()
    await handleLogin({ email: 'admin@shraddha.com', password: 'password' })

    expect(fetchPermsSpy).toHaveBeenCalled()
  })

  it('clears stale persisted session data before switching users', async () => {
    localStorage.setItem(
      'auth',
      JSON.stringify({ accessToken: 'old-token', refreshToken: 'old-refresh' }),
    )
    localStorage.setItem(
      'permission',
      JSON.stringify({ userPermissions: [{ moduleId: 'old-module' }] }),
    )
    localStorage.setItem('user-preference', 'keep-me')

    vi.spyOn(loginService, 'loginApi').mockResolvedValue({
      accessToken: 'new-token',
      refreshToken: 'new-refresh',
      userPermissions: [{ role: 'Admin', module: 'Dashboard', permissions: ['READ'] }],
    })

    const permStore = usePermissionStore()
    vi.spyOn(permStore, 'fetchAvailableModules').mockResolvedValue([])

    await useLogin().handleLogin({ email: 'new@shraddha.com', password: 'password' })

    expect(localStorage.getItem('auth')).toBeNull()
    expect(localStorage.getItem('permission')).toBeNull()
    expect(localStorage.getItem('user-preference')).toBe('keep-me')
  })
})
