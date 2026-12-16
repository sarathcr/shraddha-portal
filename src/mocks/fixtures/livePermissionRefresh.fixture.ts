import type {
  LivePermissionsDto,
  PermissionsChangedErrorDto,
} from '@/core/permissions/types/livePermissions.types'
import {
  frontendAccessControlModules,
  toBackendMenuFixture,
  type BackendModuleGrant,
  type BackendUserPermissionFixture,
} from './frontendAccessControl.fixture'

export const mockPermissionsChangedError: PermissionsChangedErrorDto = {
  statusCode: 403,
  errorCode: 'PERMISSIONS_CHANGED',
  businessError: 4031,
  message: 'User permissions have changed. Please refresh permissions.',
}

const moduleById = (id: string) => {
  const module = frontendAccessControlModules.find((item) => item.id === id)
  if (!module) throw new Error(`Unknown fixture module id ${id}`)
  return module
}

const grant = (moduleId: string, ...actions: string[]): BackendModuleGrant => {
  const module = moduleById(moduleId)
  return {
    moduleId: module.id,
    module: module.module,
    parentModuleId: module.parentModuleId ?? null,
    permissions: actions.map((permission) => ({
      permissionId: `fixture-${permission.toLowerCase()}`,
      permission,
    })),
  }
}

/**
 * Grants after an administrator edits the session's role: Events gains `Create`, Committee loses
 * `Delete`, and FundGroup is revoked entirely (FundCollection keeps Finance in the sidebar).
 */
export const livePermissionRefreshUpdatedGrants: BackendUserPermissionFixture[] = [
  {
    roleId: 'fixture-role-member',
    role: 'Member',
    modulePermissions: [
      grant('1', 'Read'),
      grant('3', 'Read', 'Create'),
      grant('4', 'Read'),
      grant('14', 'Read'),
    ],
  },
]

/** The updated grants in the `/menu` shape served after the stale-permission signal fired. */
export const mockUpdatedMenuResponse = toBackendMenuFixture(livePermissionRefreshUpdatedGrants)

export const mockLivePermissionsResponse: LivePermissionsDto = {
  userId: 12,
  roles: ['Member'],
  permissions: livePermissionRefreshUpdatedGrants[0]!.modulePermissions.map((item) => ({
    module: item.module,
    actions: item.permissions.map(({ permission }) => permission),
  })),
  permissionVersion: 3,
  accessToken: 'fixture-access-permission-v3',
}

export type { LivePermissionsDto, PermissionsChangedErrorDto }
