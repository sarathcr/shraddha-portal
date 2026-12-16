import { ref, computed } from 'vue'
import { parseCalendarDate } from '@/shared/utils/dateUtils'
import { useAuthStore } from '@/core/auth/authStore'
import { getUserIdFromToken } from '@/core/auth/tokenUtils'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { ProfileService, resolveAvatarUrl } from '../services/profileService'
import {
  sharedProfile,
  loadStatus,
  fetchProfile,
  filterDisplayRoles,
  resetProfileOnUserChange,
  toCanonicalDate,
} from './profileState'
import { buildProfileUpdate, type ProfileEdits } from './profileUpdate'

export { filterDisplayRoles, resetSharedProfile } from './profileState'
export type { UserProfile, ProfileLoadStatus } from './profileState'
export type { ProfileEdits } from './profileUpdate'

const canLoadImage = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = url
  })

export interface AvatarValidationResult {
  valid: boolean
  error?: string
}

export interface PasswordChangeResult {
  success: boolean
  message: string
}

export function useProfile() {
  const profile = sharedProfile
  try {
    resetProfileOnUserChange()
  } catch {
    // Pinia not active yet; the watcher is attached on the next call
  }

  const displayRoles = computed((): string[] => {
    return filterDisplayRoles(
      sharedProfile.roles && sharedProfile.roles.length > 0
        ? sharedProfile.roles
        : [sharedProfile.role],
    )
  })

  const isEditProfileOpen = ref(false)
  const isChangePasswordOpen = ref(false)
  const isLoading = computed(() => loadStatus.value === 'loading')

  const validateAvatar = (file: File): AvatarValidationResult => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg']
    if (!validTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'Only PNG, JPG, or JPEG images are supported.',
      }
    }

    const maxSize = 2 * 1024 * 1024 // 2MB
    if (file.size > maxSize) {
      return {
        valid: false,
        error: 'Image size must be less than 2MB.',
      }
    }

    return { valid: true }
  }

  const handleAvatarUpload = async (file: File): Promise<AvatarValidationResult> => {
    const validation = validateAvatar(file)
    if (!validation.valid) {
      return validation
    }

    if (profile.avatarUrl && profile.avatarUrl.startsWith('blob:')) {
      URL.revokeObjectURL(profile.avatarUrl)
    }

    // Set immediate preview
    profile.avatarUrl = URL.createObjectURL(file)

    try {
      const result = await ProfileService.uploadAvatar(file)
      if (result && result.avatarUrl) {
        const resolved = resolveAvatarUrl(result.avatarUrl)
        const previewUrl = profile.avatarUrl
        // Persist the server URL for the session either way, but only swap the on-screen
        // preview once the image actually loads; otherwise the avatar would vanish.
        const loadable = resolved ? await canLoadImage(resolved) : false
        const authStore = useAuthStore()
        if (loadable) {
          profile.avatarUrl = resolved
          authStore.setAvatar(resolved)
          if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
        } else {
          console.warn('Uploaded avatar could not be loaded from', resolved)
        }
      }
    } catch (err) {
      console.warn('Avatar upload network call encountered error:', err)
    }

    return { valid: true }
  }

  const updateProfile = async (edits: ProfileEdits): Promise<void> => {
    try {
      const authStore = useAuthStore()
      const userId = profile.id || getUserIdFromToken(authStore.accessToken)
      if (!userId) throw new Error('Unable to identify the current user. Please sign in again.')
      if (!profile.rawUserData) await fetchProfile(true)
      if (!profile.rawUserData) throw new Error('Unable to load your profile. Please try again.')

      const rawUserData = profile.rawUserData
      const payload = buildProfileUpdate(rawUserData, edits)
      await ProfileService.updateProfile(userId, payload)

      const { name, phoneNumber, dob, joinedDate } = payload
      profile.name = name
      profile.phone = phoneNumber
      profile.dob = toCanonicalDate(dob)
      profile.joinedDate = toCanonicalDate(joinedDate)
      profile.rawUserData = { ...rawUserData, name, phoneNumber, dob, joinedDate }
      authStore.setUser({
        id: userId,
        name,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
      })
    } catch (err) {
      console.warn('Failed to update profile on backend:', err)
      throw err
    } finally {
      isEditProfileOpen.value = false
    }
  }

  const changePassword = async (
    currentPass: string,
    newPass: string,
    confirmPass: string,
  ): Promise<PasswordChangeResult> => {
    if (!currentPass.trim()) {
      return { success: false, message: 'Current password is required.' }
    }

    if (newPass.length < 6) {
      return {
        success: false,
        message: 'New password must be at least 6 characters long.',
      }
    }

    if (newPass !== confirmPass) {
      return { success: false, message: 'New password and confirm password do not match.' }
    }

    try {
      await ProfileService.changePassword({
        currentPassword: currentPass,
        newPassword: newPass,
        confirmPassword: confirmPass,
      })
      isChangePasswordOpen.value = false
      return { success: true, message: 'Password updated successfully.' }
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { message?: string; errorValue?: string } }
        message?: string
      }
      const msg =
        axiosErr?.response?.data?.message ||
        axiosErr?.response?.data?.errorValue ||
        axiosErr?.message ||
        'Failed to update password.'
      return { success: false, message: msg }
    }
  }

  const getParsedDOB = (): Date | null => parseCalendarDate(profile.dob)
  const getParsedJoinedDate = (): Date | null => parseCalendarDate(profile.joinedDate)

  return {
    profile,
    displayRoles,
    isEditProfileOpen,
    isChangePasswordOpen,
    isLoading,
    loadStatus,
    fetchProfile,
    validateAvatar,
    handleAvatarUpload,
    updateProfile,
    changePassword,
    getParsedDOB,
    getParsedJoinedDate,
  }
}

/**
 * Reloads the signed-in user's profile (header, account menu and profile page roles) and their
 * permissions (sidebar and access checks), e.g. after their own role assignments change.
 */
export async function refreshSignedInUser(): Promise<void> {
  await Promise.all([
    usePermissionStore().refreshUserPermissions(),
    useProfile().fetchProfile(true),
  ])
}
