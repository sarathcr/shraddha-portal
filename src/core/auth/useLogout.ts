import router from '@/core/router'
import { useLoaderStore } from '@/core/loader/loaderStore'
import { clearPersistedUserSession } from '@/core/auth/sessionStorage'

/** How long the sign-out loader plays before the session is cleared and login is shown. */
export const SIGN_OUT_DURATION_MS = 1400

export function useLogout() {
  const loader = useLoaderStore()

  const signOut = async (): Promise<void> => {
    if (loader.globalLoader) return

    await loader.runWithGlobalLoader(
      {
        title: 'Signing you out',
        icon: 'pi pi-sign-out',
        progressDuration: SIGN_OUT_DURATION_MS,
      },
      async () => {
        clearPersistedUserSession()
        await router.push('/login')
      },
      // Keep the session intact until the animation has played, then switch to login
      { minDuration: SIGN_OUT_DURATION_MS, timing: 'after' },
    )
  }

  return { signOut }
}
