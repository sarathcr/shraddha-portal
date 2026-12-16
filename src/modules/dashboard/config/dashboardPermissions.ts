import { MODULE_IDS } from '@/core/permissions/moduleIds'
import type { ModuleId } from '@/core/permissions/moduleIds'
import type { Permission } from '@/core/permissions/permission.types'

export interface DashboardPermission {
  moduleId: ModuleId
  permission: Permission | 'APPROVEREJECT'
}

/** What each dashboard item needs; one place to correct the table */
export const DASHBOARD_PERMISSIONS = {
  events: { moduleId: MODULE_IDS.Events, permission: 'READ' },
  finance: { moduleId: MODULE_IDS.Finance, permission: 'READ' },
  members: { moduleId: MODULE_IDS.RolesAndAccess, permission: 'READ' },
  committee: { moduleId: MODULE_IDS.Committee, permission: 'READ' },
  newEvent: { moduleId: MODULE_IDS.Events, permission: 'CREATE' },
  approvals: { moduleId: MODULE_IDS.Approvals, permission: 'APPROVEREJECT' },
} as const satisfies Record<string, DashboardPermission>

export type DashboardAccessKey = keyof typeof DASHBOARD_PERMISSIONS

/** Tournaments have no backend yet: data only in mock mode, Coming Soon otherwise */
export const isTournamentsEnabled = (): boolean => import.meta.env.VITE_USE_MOCK_API === 'true'

/** Recent Activity card size: the request passes this as `limit` */
export const DASHBOARD_ACTIVITY_LIMIT = 5
