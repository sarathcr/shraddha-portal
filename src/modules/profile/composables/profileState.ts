/**
 * The signed-in user's profile and its load status, shared by the header, the profile page and
 * role administration. Consumers go through `useProfile`.
 */
import { reactive, ref, effectScope, watch, type EffectScope } from 'vue'
import { useAuthStore } from '@/core/auth/authStore'
import { getUserIdFromToken } from '@/core/auth/tokenUtils'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { formatDateForAPI, parseCalendarDate } from '@/shared/utils/dateUtils'
import { displayRoles as pickDisplayRoles } from '@/shared/utils/roleBadge'
import { ProfileService, resolveAvatarUrl, type UserResponseDto } from '../services/profileService'

export interface UserProfile {
  id?: string
  name: string
  email: string
  role: string
  roles?: string[]
  phone: string
  /** `YYYY-MM-DD` */
  dob: string | null
  /** `YYYY-MM-DD` */
  joinedDate: string | null
  avatarUrl: string | null
  rawUserData?: UserResponseDto | null
}

export type ProfileLoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/** Same rule as the users table, so the header, profile and table show the same roles */
export function filterDisplayRoles(roles: string[]): string[] {
  return roles?.length ? pickDisplayRoles(roles, (role) => role) : []
}

const readAuthUser = () => {
  try {
    return useAuthStore().user
  } catch {
    // Pinia not yet active in test or outside Vue context
    return null
  }
}

const readPermissionRoles = (): string[] => {
  try {
    const roles = usePermissionStore().userPermissions.map((p) => p.role)
    return filterDisplayRoles([...new Set(roles.filter(Boolean))])
  } catch {
    // Pinia not yet active
    return []
  }
}

/** Placeholder built from browser storage until the server profile arrives */
const createDefaultProfile = (): UserProfile => {
  const authUser = readAuthUser()
  const roles = readPermissionRoles()
  return {
    id: authUser?.id,
    name: authUser?.name || '',
    email: authUser?.email || '',
    role: roles.join(', '),
    roles,
    phone: '',
    dob: null,
    joinedDate: null,
    avatarUrl: authUser?.avatarUrl || null,
    rawUserData: null,
  }
}

export const sharedProfile = reactive<UserProfile>(createDefaultProfile())
export const loadStatus = ref<ProfileLoadStatus>('idle')

let inFlightFetchPromise: Promise<void> | null = null
// Identifies the newest request, so an older or discarded one cannot change the shared state
let latestRequest = 0
// The user the load status and in-flight request belong to
let stateUserId: string | null = null
// Id of the user whose profile was fetched from the server in this page session. The default
// profile is only a placeholder (its roles come from the cached permissions, which miss roles
// without module access), so it never counts as loaded.
let loadedForUserId: string | null = null

export function resetSharedProfile(): void {
  inFlightFetchPromise = null
  latestRequest += 1
  stateUserId = null
  loadedForUserId = null
  loadStatus.value = 'idle'
  Object.assign(sharedProfile, createDefaultProfile())
}

// The profile is shared app-wide, so it must be cleared whenever the signed-in user changes;
// otherwise the next user to log in sees the previous user's name, roles and avatar.
let watchedAuthStore: ReturnType<typeof useAuthStore> | null = null
let authWatchScope: EffectScope | null = null
export const resetProfileOnUserChange = (): void => {
  const authStore = useAuthStore()
  if (watchedAuthStore === authStore) return
  authWatchScope?.stop()
  watchedAuthStore = authStore
  authWatchScope = effectScope(true)
  authWatchScope.run(() => {
    watch(
      () => getUserIdFromToken(authStore.accessToken),
      (userId, previousUserId) => {
        // A fetch for the new user may start before this runs; it must survive
        if (userId === previousUserId || (userId && userId === stateUserId)) return
        resetSharedProfile()
      },
    )
  })
}

/** A server date as `YYYY-MM-DD`, or `null` when it is empty or not a real date */
export const toCanonicalDate = (value: string | null | undefined): string | null =>
  formatDateForAPI(parseCalendarDate(value)) || null

/** Replaces every field so nothing from a previous user can remain */
const applyUserData = (userData: UserResponseDto): void => {
  const roles = filterDisplayRoles((userData.roles ?? []).map((r) => r.roleName))
  Object.assign(sharedProfile, {
    id: userData.id,
    rawUserData: userData,
    name: userData.name || '',
    email: userData.email || '',
    dob: toCanonicalDate(userData.dob),
    phone: userData.phoneNumber || '',
    joinedDate: toCanonicalDate(userData.joinedDate),
    roles,
    role: roles.join(', '),
    avatarUrl: userData.avatarUrl ? resolveAvatarUrl(userData.avatarUrl) : null,
  })
  const authStore = useAuthStore()
  authStore.setAvatar(sharedProfile.avatarUrl)
  authStore.setUser({
    id: userData.id,
    name: sharedProfile.name,
    email: sharedProfile.email,
    avatarUrl: sharedProfile.avatarUrl,
  })
}

/** Never throws; the outcome is reported through `loadStatus` */
const requestProfile = async (userId: string, request: number): Promise<void> => {
  const authStore = useAuthStore()
  // A response that arrives after logout or a switch to another account changes nothing
  const isStale = (): boolean =>
    request !== latestRequest || getUserIdFromToken(authStore.accessToken) !== userId
  try {
    const userData = await ProfileService.getProfile(userId)
    if (isStale()) return
    if (!userData) throw new Error('The profile response was empty.')
    applyUserData(userData)
    loadedForUserId = userId
    loadStatus.value = 'ready'
  } catch (err) {
    console.warn('Failed to fetch profile from server:', err)
    // A failed refresh keeps the loaded profile on screen
    if (!isStale() && loadStatus.value !== 'ready') loadStatus.value = 'error'
  } finally {
    if (request === latestRequest) inFlightFetchPromise = null
  }
}

export async function fetchProfile(force = false): Promise<void> {
  // 1. Merge duplicate requests into the one in flight. A forced fetch waits for it and then
  // fetches again, because the in-flight response may predate the change that forced it.
  const authStore = useAuthStore()
  while (inFlightFetchPromise && stateUserId === getUserIdFromToken(authStore.accessToken)) {
    if (!force) return inFlightFetchPromise
    await inFlightFetchPromise
  }

  const userId = getUserIdFromToken(authStore.accessToken)

  // 2. Cached data only counts if it belongs to the user who is signed in now
  if (!force && userId && loadedForUserId === userId) return
  // Before any fetch, the placeholder profile says whose data is held
  const heldUserId = stateUserId ?? sharedProfile.id
  if (heldUserId && heldUserId !== userId) resetSharedProfile()

  if (!userId) {
    loadStatus.value = 'error'
    return
  }

  stateUserId = userId
  if (loadStatus.value !== 'ready') loadStatus.value = 'loading'
  latestRequest += 1
  inFlightFetchPromise = requestProfile(userId, latestRequest)
  return inFlightFetchPromise
}
