import type { ModuleApiData } from '@/core/permissions/types/module.types'

export interface BackendPermissionValue {
  permissionId: string
  permission: string
}

export interface BackendModuleGrant {
  moduleId: string
  module: string
  parentModuleId: number | null
  permissions: BackendPermissionValue[]
}

export interface BackendUserPermissionFixture {
  roleId: string
  role: string
  modulePermissions: BackendModuleGrant[]
}

/** The backend `/modules` catalog: IDs match `MODULE_IDS`. [id, name, parentModuleId, parentName] */
const BACKEND_MODULES = [
  ['1', 'Dashboard', null, null],
  ['3', 'Events', null, null],
  ['11', 'Meeting Minutes', 3, 'Events'],
  ['7', 'Birthday Events', 3, 'Events'],
  ['10', 'Feedbacks', null, null],
  ['4', 'Committee', null, null],
  ['12', 'Requests', null, null],
  ['5', 'Approvals', null, null],
  ['6', 'Finance', null, null],
  ['13', 'Fund Groups', 6, 'Finance'],
  ['14', 'Fund Collection', 6, 'Finance'],
  ['1002', 'Settings', null, null],
  ['2', 'Roles and Access', 1002, 'Settings'],
  ['15', 'Event Types', 1002, 'Settings'],
  ['16', 'Request Types', 1002, 'Settings'],
  ['17', 'General', 1002, 'Settings'],
] as const

export const frontendAccessControlModules: ModuleApiData[] = BACKEND_MODULES.map(
  ([id, module, parentModuleId, parentModuleName]) => ({
    id,
    module,
    parentModuleId,
    parentModuleName,
    isActive: true,
  }),
)

const makePermissionValues = (permissions: string[]): BackendPermissionValue[] =>
  permissions.map((permission) => ({
    permissionId: `fixture-${permission.toLowerCase()}`,
    permission,
  }))

const makeGrant = (
  moduleId: string,
  module: string,
  parentModuleId: number | null,
  ...permissions: string[]
) => ({
  moduleId,
  module,
  parentModuleId,
  permissions: makePermissionValues(permissions),
})

const rootGrant = (moduleId: string, module: string, ...permissions: string[]) =>
  makeGrant(moduleId, module, null, ...permissions)

const childGrant = (
  moduleId: string,
  module: string,
  parentModuleId: number,
  ...permissions: string[]
) => makeGrant(moduleId, module, parentModuleId, ...permissions)

const backendKeys = ['Read', 'Create', 'Update', 'Delete', 'ApproveReject', 'Manage']
const fullGrants: BackendModuleGrant[] = BACKEND_MODULES.map(([id, module, parentModuleId]) =>
  makeGrant(id, module, parentModuleId, ...backendKeys),
)

export const frontendAccessControlFixtures = {
  fullAccess: [{ roleId: 'fixture-role-full', role: 'Portal User', modulePermissions: fullGrants }],
  selectedModule: [
    {
      roleId: 'fixture-role-selected',
      role: 'Portal User',
      modulePermissions: [rootGrant('3', 'Events', 'Read')],
    },
  ],
  restrictedSubmodule: [
    {
      roleId: 'fixture-role-restricted-submodule',
      role: 'Portal User',
      modulePermissions: [childGrant('13', 'Fund Groups', 6, 'Read', 'Update')],
    },
  ],
  viewOnly: [
    {
      roleId: 'fixture-role-view-only',
      role: 'Portal User',
      modulePermissions: [childGrant('14', 'Fund Collection', 6, 'Read')],
    },
  ],
  partialAction: [
    {
      roleId: 'fixture-role-partial-action',
      role: 'Portal User',
      modulePermissions: [childGrant('14', 'Fund Collection', 6, 'Read', 'Create')],
    },
  ],
  noPermission: [{ roleId: 'fixture-role-none', role: 'Portal User', modulePermissions: [] }],
  changedPermissionBefore: [
    {
      roleId: 'fixture-role-changed',
      role: 'Portal User',
      modulePermissions: [rootGrant('3', 'Events', 'Read', 'Create', 'Update')],
    },
  ],
  changedPermissionAfter: [
    {
      roleId: 'fixture-role-changed',
      role: 'Portal User',
      modulePermissions: [rootGrant('3', 'Events', 'Read')],
    },
  ],
} satisfies Record<string, BackendUserPermissionFixture[]>

export type FrontendAccessControlProfile = keyof typeof frontendAccessControlFixtures

export const frontendAccessControlProfileFromEmail = (
  email: string,
): FrontendAccessControlProfile => {
  const normalizedEmail = email.toLowerCase()
  if (normalizedEmail.includes('restricted')) return 'restrictedSubmodule'
  if (normalizedEmail.includes('view-only')) return 'viewOnly'
  if (normalizedEmail.includes('partial')) return 'partialAction'
  if (normalizedEmail.includes('selected')) return 'selectedModule'
  if (normalizedEmail.includes('no-access')) return 'noPermission'
  if (normalizedEmail.includes('updated')) return 'changedPermissionBefore'
  return 'fullAccess'
}

export const mockLoginResponseForProfile = (profile: FrontendAccessControlProfile) => ({
  accessToken: `fixture-access-${profile}`,
  refreshToken: `fixture-refresh-${profile}`,
  userPermissions: frontendAccessControlFixtures[profile],
})

/** Convert grouped login-style grants to the legacy `/menu` boolean shape without dropping newer keys. */
export const toBackendMenuFixture = (users: BackendUserPermissionFixture[]) =>
  users.flatMap((user) =>
    user.modulePermissions.map((grant) => {
      const keys = new Set(grant.permissions.map(({ permission }) => permission.toUpperCase()))
      return {
        roleId: user.roleId,
        role: user.role,
        moduleId: grant.moduleId,
        module: grant.module,
        parentModuleId: grant.parentModuleId,
        read: keys.has('READ'),
        create: keys.has('CREATE'),
        update: keys.has('UPDATE'),
        delete: keys.has('DELETE'),
        permissions: [...keys],
      }
    }),
  )

export const mockMenuResponseForProfile = (profile: FrontendAccessControlProfile) =>
  toBackendMenuFixture(frontendAccessControlFixtures[profile])
