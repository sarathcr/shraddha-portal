import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { SIGN_OUT_DURATION_MS, useLogout } from '@/core/auth/useLogout'
import { useLoaderStore } from '@/core/loader/loaderStore'

const pushMock = vi.fn()
vi.mock('@/core/router', () => ({
  default: { push: (...args: unknown[]) => pushMock(...args) },
}))

describe('useLogout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    pushMock.mockReset().mockResolvedValue(undefined)
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows the global loader, then clears the session and goes to login after the animation', async () => {
    const clearTokens = vi.spyOn(useAuthStore(), 'clearTokens')
    const clearPermissions = vi.spyOn(usePermissionStore(), 'clearPermissions')
    const loader = useLoaderStore()
    const { signOut } = useLogout()

    const pending = signOut()
    expect(loader.globalLoader).toMatchObject({
      title: 'Signing you out',
      icon: 'pi pi-sign-out',
      progressDuration: SIGN_OUT_DURATION_MS,
    })
    expect(clearTokens).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(SIGN_OUT_DURATION_MS)
    await pending

    expect(clearTokens).toHaveBeenCalledOnce()
    expect(clearPermissions).toHaveBeenCalledOnce()
    expect(pushMock).toHaveBeenCalledWith('/login')
    expect(loader.globalLoader).toBeNull()
  })

  it('ignores repeated sign-out clicks while one is in progress', async () => {
    const { signOut } = useLogout()

    const first = signOut()
    await signOut()
    await vi.advanceTimersByTimeAsync(SIGN_OUT_DURATION_MS)
    await first

    expect(pushMock).toHaveBeenCalledOnce()
  })

  it('skips the delay when the user prefers reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { signOut } = useLogout()

    const pending = signOut()
    await vi.advanceTimersByTimeAsync(0)
    await pending

    expect(pushMock).toHaveBeenCalledWith('/login')
  })

  it('hides the global loader even if navigation fails', async () => {
    pushMock.mockRejectedValueOnce(new Error('navigation failed'))
    const loader = useLoaderStore()
    const { signOut } = useLogout()

    const pending = signOut()
    const assertion = expect(pending).rejects.toThrow('navigation failed')
    await vi.advanceTimersByTimeAsync(SIGN_OUT_DURATION_MS)
    await assertion

    expect(loader.globalLoader).toBeNull()
  })
})
