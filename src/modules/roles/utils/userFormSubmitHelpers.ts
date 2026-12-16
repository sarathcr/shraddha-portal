import * as yup from 'yup'
import type { User, OptionItem } from '@/modules/roles/types/user.types'
import { userSchema } from '@/modules/roles/schemas/userSchema'
import { hasUserChanges, buildUserPayload } from './userHelpers'
import type { useAppToast } from '@/shared/composables/useAppToast'

export interface UserFormSubmitParams {
  payload: User
  originalUser: User | null
  editableUser: User | null
  createUser: (user: User) => Promise<boolean>
  editUser: (user: User) => Promise<boolean>
  teams: OptionItem[]
  roles: OptionItem[]
  toast: ReturnType<typeof useAppToast>
}

export async function executeUserFormSubmit({
  payload,
  originalUser,
  editableUser,
  createUser,
  editUser,
  teams,
  roles,
  toast,
}: UserFormSubmitParams): Promise<boolean> {
  if (!originalUser || !editableUser) {
    return await createUser(payload)
  }

  const roleIds = Array.isArray(payload.roles) ? payload.roles.map(String) : []
  const team = teams.find((opt) => opt.value === payload.teamId)?.label ?? ''
  const newData = {
    name: payload.name,
    employeeId: payload.employeeId,
    dob: payload.dob,
    email: payload.email,
    designation: payload.designation ?? '',
    team,
    roles: roleIds,
  }
  const originalTeamName = teams.find((opt) => opt.value === originalUser?.teamId)?.label ?? null

  try {
    await userSchema.validate(
      {
        ...newData,
        roles: roleIds.map((id) => roles.find((r) => r.value === id)?.label ?? '').join(', '),
      },
      { abortEarly: false },
    )
    if (!hasUserChanges(originalUser, newData, originalTeamName, roleIds, payload.isActive)) {
      toast.add({
        severity: 'info',
        summary: 'No Changes',
        detail: 'No modifications were made.',
        life: 3000,
      })
      return true
    }

    const userToSave = buildUserPayload(
      { ...editableUser, isActive: payload.isActive },
      { ...newData, status: payload.isActive },
      roleIds,
      payload.teamId,
    )
    return await editUser(userToSave)
  } catch (validationError) {
    if (validationError instanceof yup.ValidationError) {
      validationError.inner.forEach((error) => {
        toast.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: error.message,
          life: 5000,
        })
      })
    }
    return false
  }
}
