import { ref } from 'vue'
import { useRouter, type Router } from 'vue-router'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { LoginCredentials } from '@/modules/auth/types/login.types'
import { loginApi } from '@/modules/auth/services/loginService'
import { resolveAvatarUrl } from '@/modules/profile/services/profileService'
import { useAppToast } from '@/shared/composables/useAppToast'
import { useLoaderStore } from '@/core/loader/loaderStore'
import { clearPersistedUserSession } from '@/core/auth/sessionStorage'

/** Minimum time the sign-in loader stays up, so a fast response doesn't just flash it. */
export const SIGN_IN_MIN_DURATION_MS = 1200

// Authenticates, loads permissions and opens the dashboard (behind the global loader)
async function signIn(credentials: LoginCredentials, router: Router): Promise<void> {
  // Start every login with a clean session, including failed-login attempts.
  clearPersistedUserSession()
  const authStore = useAuthStore()
  const permissionStore = usePermissionStore()
  const response = await loginApi(credentials)

  // Clear again after the API returns, in case cross-tab storage or a persisted
  // store was repopulated while authentication was in progress.
  clearPersistedUserSession()
  authStore.setTokens(response.accessToken, response.refreshToken)

  if (response.avatarUrl || response.name || response.email) {
    authStore.setUser({
      name: response.name,
      email: response.email,
      avatarUrl: resolveAvatarUrl(response.avatarUrl),
    })
  }

  if (Array.isArray(response.userPermissions) && response.userPermissions.length > 0) {
    permissionStore.setPermissions(response.userPermissions)
  } else {
    await permissionStore.fetchUserPermissions()
  }

  // Always reload: a persisted catalog may predate newly added modules and hide them
  await permissionStore.fetchAvailableModules(true)
  await router.push('/dashboard')
}

export function useLogin() {
  const router = useRouter()
  const toast = useAppToast()
  const loader = useLoaderStore()

  const isLoading = ref<boolean>(false)

  const handleLogin = async (credentials: LoginCredentials): Promise<void> => {
    isLoading.value = true
    try {
      await loader.runWithGlobalLoader(
        {
          title: 'Signing you in',
          icon: 'pi pi-sign-in',
        },
        () => signIn(credentials, router),
        { minDuration: SIGN_IN_MIN_DURATION_MS },
      )

      toast.add({
        severity: 'success',
        summary: 'Welcome Back',
        detail: 'Logged in successfully',
        life: 3000,
      })
    } catch (error: unknown) {
      console.error('Login failed:', error)
      const err = error as { response?: { data?: { message?: string } } }
      toast.add({
        severity: 'error',
        summary: 'Authentication Error',
        detail: err.response?.data?.message || 'Invalid username or password',
        life: 4000,
      })
    } finally {
      isLoading.value = false
    }
  }

  return {
    handleLogin,
    isLoading,
  }
}
