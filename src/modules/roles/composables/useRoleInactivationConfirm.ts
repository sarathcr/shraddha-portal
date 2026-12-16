import { computed, ref } from 'vue'
import type { Role } from '@/modules/roles/types/role.types'

/**
 * Asks for confirmation before a role is switched to Inactive from the role list.
 * Activation goes straight through. The role's `isActive` only changes when
 * `onStatusToggle` succeeds, so Cancel or a failed request leaves it Active.
 */
export function useRoleInactivationConfirm(
  onStatusToggle: (role: Role, newStatus: boolean) => Promise<void>,
) {
  const pendingRole = ref<Role | null>(null)
  const isInactivating = ref(false)

  const inactivationDialogVisible = computed({
    get: () => pendingRole.value !== null,
    set: (visible: boolean) => {
      if (!visible && !isInactivating.value) pendingRole.value = null
    },
  })

  const inactivationMessage = computed(() =>
    pendingRole.value
      ? `Are you sure you want to inactivate "${pendingRole.value.roleName}"? ` +
        'Users assigned to this role will lose the permissions it grants.'
      : '',
  )

  const requestStatusChange = async (role: Role, newStatus: boolean): Promise<void> => {
    if (newStatus) {
      await onStatusToggle(role, true)
      return
    }
    pendingRole.value = role
  }

  const confirmInactivation = async (): Promise<void> => {
    const role = pendingRole.value
    if (!role || isInactivating.value) return
    isInactivating.value = true
    try {
      await onStatusToggle(role, false)
    } finally {
      isInactivating.value = false
      pendingRole.value = null
    }
  }

  const cancelInactivation = (): void => {
    if (!isInactivating.value) pendingRole.value = null
  }

  return {
    inactivationDialogVisible,
    inactivationMessage,
    isInactivating,
    requestStatusChange,
    confirmInactivation,
    cancelInactivation,
  }
}
