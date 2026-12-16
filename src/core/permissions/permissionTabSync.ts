import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { enforceCurrentRouteAccess } from '@/core/router'

/** localStorage keys written by `pinia-plugin-persistedstate` for the two session stores. */
const SESSION_STORAGE_KEYS = new Set(['auth', 'permission'])

let installed = false

/** Applies a session change another tab wrote, then re-checks the route this tab is on. */
export function handleSessionStorageEvent(event: Pick<StorageEvent, 'key'>): void {
  // `key` is null when another tab cleared all of localStorage
  if (event.key !== null && !SESSION_STORAGE_KEYS.has(event.key)) return
  useAuthStore().$hydrate()
  usePermissionStore().$hydrate()
  enforceCurrentRouteAccess()
}

/**
 * Keeps open tabs on the same session in step: when one tab refreshes permissions (or logs out),
 * the others load the new token and grants from storage instead of calling the backend.
 * Install once, after Pinia is active.
 */
export function setupPermissionTabSync(target: Window = window): void {
  if (installed) return
  installed = true
  target.addEventListener('storage', handleSessionStorageEvent)
}

/** Test helper: lets a spec install the listener again. */
export function resetPermissionTabSync(target: Window = window): void {
  target.removeEventListener('storage', handleSessionStorageEvent)
  installed = false
}
