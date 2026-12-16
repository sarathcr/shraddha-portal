/** Runs the profile page's actions and reports each outcome as a toast */
import { useAppToast } from '@/shared/composables/useAppToast'
import type { ProfileEdits, useProfile } from './useProfile'

type ProfileActions = Pick<
  ReturnType<typeof useProfile>,
  'handleAvatarUpload' | 'updateProfile' | 'changePassword'
>

type ApiError = {
  response?: { data?: { message?: string; errorValue?: string } }
  message?: string
}

const apiReason = (error: unknown, fallback: string): string => {
  const { response, message } = error as ApiError
  return response?.data?.message || response?.data?.errorValue || message || fallback
}

export function useProfileActions(actions: ProfileActions) {
  const toast = useAppToast()
  const showSuccess = (summary: string, detail: string) =>
    toast.add({ severity: 'success', summary, detail, life: 3000 })
  const showError = (summary: string, detail: string) =>
    toast.add({ severity: 'error', summary, detail, life: 4000 })

  const uploadAvatar = async (file: File) => {
    const result = await actions.handleAvatarUpload(file)
    if (result.valid) showSuccess('Avatar Updated', 'Profile picture updated successfully.')
    else showError('Upload Error', result.error || 'Failed to upload profile picture.')
  }

  const saveProfile = async (data: ProfileEdits) => {
    try {
      await actions.updateProfile(data)
      showSuccess('Profile Updated', 'Personal details updated successfully.')
    } catch (error) {
      const fallback = 'Unable to update your profile. Please try again.'
      showError('Profile Update Failed', apiReason(error, fallback))
    }
  }

  const savePassword = async (payload: {
    currentPass: string
    newPass: string
    confirmPass: string
  }) => {
    const { currentPass, newPass, confirmPass } = payload
    const result = await actions.changePassword(currentPass, newPass, confirmPass)
    if (result.success) showSuccess('Success', result.message)
    else showError('Password Error', result.message)
  }

  return { uploadAvatar, saveProfile, savePassword }
}
