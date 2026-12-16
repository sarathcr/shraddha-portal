import { computed, type ComputedRef } from 'vue'
import type { ModuleId } from '@/core/permissions/moduleIds'
import { canPerformAction, hasModuleAccess } from '@/core/permissions/permissionChecker'

export interface ModulePermissions {
  canRead: ComputedRef<boolean>
  canCreate: ComputedRef<boolean>
  canUpdate: ComputedRef<boolean>
  canDelete: ComputedRef<boolean>
  hasAnyAccess: ComputedRef<boolean>
  canApproveReject: ComputedRef<boolean>
}

export function useModulePermissions(moduleId: ModuleId): ModulePermissions {
  const hasAnyAccess = computed(() => hasModuleAccess(moduleId))

  const canRead = computed(() => canPerformAction(moduleId, 'READ'))
  const canCreate = computed(() => canPerformAction(moduleId, 'CREATE'))
  const canUpdate = computed(() => canPerformAction(moduleId, 'UPDATE'))
  const canDelete = computed(() => canPerformAction(moduleId, 'DELETE'))
  const canApproveReject = computed(() => canPerformAction(moduleId, 'APPROVEREJECT'))

  return {
    canRead,
    canCreate,
    canUpdate,
    canDelete,
    hasAnyAccess,
    canApproveReject,
  }
}
