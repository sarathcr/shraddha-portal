import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { Permission } from '@/core/permissions/permission.types'
import type { ModuleId } from '@/core/permissions/moduleIds'

/**
 * Access checks take a backend module ID (see `MODULE_IDS`) and match grants by `moduleId` only:
 * module names are never compared, so renaming a module does not change who can see it.
 */

export function hasModuleAccess(moduleId: ModuleId): boolean {
  return hasPermission(moduleId, 'READ')
}

export function hasPermission(moduleId: ModuleId, requiredPermission: Permission): boolean {
  const grants = permissionsForModule(moduleId)
  const required = normalizePermissionKey(requiredPermission)
  if (required === 'READ') return grants.size > 0
  return grants.has(required)
}

export function hasAnyPermission(moduleId: ModuleId, requiredPermissions: Permission[]): boolean {
  return requiredPermissions.some((permission) => hasPermission(moduleId, permission))
}

export function hasAllPermissions(moduleId: ModuleId, requiredPermissions: Permission[]): boolean {
  return requiredPermissions.every((permission) => hasPermission(moduleId, permission))
}

const normalizePermissionKey = (permission: string): Permission =>
  permission.replace(/[\s_-]+/g, '').toUpperCase() as Permission

const permissionsForModule = (moduleId: ModuleId): Set<Permission> => {
  const store = usePermissionStore()
  return store.userPermissions.reduce((permissions, grant) => {
    if (grant.moduleId != null && String(grant.moduleId) === moduleId) {
      grant.permissions.forEach((permission) => permissions.add(normalizePermissionKey(permission)))
    }
    return permissions
  }, new Set<Permission>())
}

/** True when the catalog is not loaded yet, or lists this module as active. */
export function isModuleActiveInCatalog(moduleId: ModuleId): boolean {
  const store = usePermissionStore()
  if (!store.availableModules.length) return true
  const found = store.availableModules.find((module) => String(module.id) === moduleId)
  return !!found && found.isActive !== false
}

export function hasEffectiveModuleAccess(moduleId: ModuleId): boolean {
  return isModuleActiveInCatalog(moduleId) && hasModuleAccess(moduleId)
}

export function canPerformAction(
  moduleId: ModuleId,
  specificPermission: Permission | 'MANAGE' | 'APPROVEREJECT',
): boolean {
  if (!isModuleActiveInCatalog(moduleId)) return false
  return (
    hasPermission(moduleId, specificPermission as Permission) ||
    (specificPermission !== 'MANAGE' && hasPermission(moduleId, 'MANAGE'))
  )
}
