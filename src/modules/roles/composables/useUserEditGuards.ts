import { computed, watch, type ComputedRef, type Ref } from 'vue'
import { useAuthStore } from '@/core/auth/authStore'
import { getUserIdFromToken } from '@/core/auth/tokenUtils'
import type { User } from '@/modules/roles/types/user.types'
import { isSuperAdminUser } from '../utils/userHelpers'

export const SUPER_ADMIN_LOCKED_REASON = 'Super Admin users cannot be edited or deleted'

/**
 * Edit rules for the Users tab: nobody can edit or delete a Super Admin, and a user editing their
 * own record cannot change their own roles or status.
 */
export function useUserEditGuards(
  canUpdate: Ref<boolean>,
  editingUser: Ref<User | null>,
  selectedUsers?: Ref<User[]>,
): {
  canEditUser: (user: User) => boolean
  canDeleteUser: (user: User) => boolean
  /** Why Edit and Delete are disabled for this user, or undefined when they are allowed */
  lockedReason: (user: User) => string | undefined
  isEditingSelf: ComputedRef<boolean>
} {
  const authStore = useAuthStore()
  const currentUserId = computed((): string | null => getUserIdFromToken(authStore.accessToken))

  const canEditUser = (user: User): boolean => canUpdate.value && !isSuperAdminUser(user)
  const canDeleteUser = (user: User): boolean => !isSuperAdminUser(user)
  const lockedReason = (user: User): string | undefined =>
    isSuperAdminUser(user) ? SUPER_ADMIN_LOCKED_REASON : undefined

  const isEditingSelf = computed((): boolean => {
    const id = editingUser.value?.id
    return !!id && !!currentUserId.value && id === currentUserId.value
  })

  // Super Admins cannot be deleted, so keep them out of the bulk-delete selection too
  if (selectedUsers) {
    watch(selectedUsers, (selected) => {
      if (selected.some(isSuperAdminUser)) selectedUsers.value = selected.filter(canDeleteUser)
    })
  }

  return { canEditUser, canDeleteUser, lockedReason, isEditingSelf }
}
