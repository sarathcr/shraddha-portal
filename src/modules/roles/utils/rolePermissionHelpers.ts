import type { Role } from '@/modules/roles/types/role.types'

export interface GroupedRolePermission {
  moduleName: string
  permissions: string[]
}

export const groupRolePermissions = (
  modulePermissions: Role['modulePermissions'] | undefined,
  moduleNames: Record<string, string>,
): GroupedRolePermission[] =>
  (modulePermissions ?? []).map((module) => ({
    moduleName:
      moduleNames[String(module.moduleId)] ||
      (module as { moduleName?: string }).moduleName ||
      `Module ID ${module.moduleId}`,
    permissions: module.permissions ?? [],
  }))
