import { useAuthStore } from './authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'

export const PERSISTED_SESSION_KEYS = ['auth', 'permission'] as const

/** Clear all state that belongs to the currently signed-in user. */
export function clearPersistedUserSession(): void {
  useAuthStore().clearTokens()
  usePermissionStore().clearPermissions()

  if (typeof localStorage !== 'undefined') {
    for (const key of PERSISTED_SESSION_KEYS) {
      localStorage.removeItem(key)
    }
  }
}
