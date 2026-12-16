export interface ModuleApiData {
  id: string
  module: string
  parentModuleId?: number | null
  parentModuleName?: string | null
  isActive?: boolean
}

export interface ModuleTreeNode extends ModuleApiData {
  subModules: ModuleTreeNode[]
}

export interface ModuleRolePermissionInput {
  roleId: number
  permissions: string[]
}

export interface SaveModulePayload {
  module: string
  parentModuleId?: number | null
  isActive: boolean
  rolePermissions?: ModuleRolePermissionInput[] | null
}

export interface DeleteModuleResult {
  message: string
  deletedModuleCount: number
  removedPermissionCount: number
}
