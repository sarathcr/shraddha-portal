import { ref, type Ref } from 'vue'
import type { User } from '@/modules/roles/types/user.types'

/** Selection and confirm-dialog state for deleting several users at once. */
export const useBulkUserDelete = (
  deleteUsers: (users: User[]) => Promise<{ succeeded: number; failed: number }>,
): {
  selectedUsers: Ref<User[]>
  bulkDeleteDialogVisible: Ref<boolean>
  isBulkDeleting: Ref<boolean>
  confirmBulkDelete: () => Promise<void>
} => {
  const selectedUsers = ref<User[]>([])
  const bulkDeleteDialogVisible = ref(false)
  const isBulkDeleting = ref(false)

  const confirmBulkDelete = async (): Promise<void> => {
    if (!selectedUsers.value.length || isBulkDeleting.value) return
    isBulkDeleting.value = true
    try {
      const result = await deleteUsers(selectedUsers.value)
      if (result.failed === 0 && result.succeeded === selectedUsers.value.length) {
        selectedUsers.value = []
        bulkDeleteDialogVisible.value = false
      }
    } finally {
      isBulkDeleting.value = false
    }
  }

  return { selectedUsers, bulkDeleteDialogVisible, isBulkDeleting, confirmBulkDelete }
}
