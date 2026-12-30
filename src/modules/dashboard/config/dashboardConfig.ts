import { MODULE_IDS, type ModuleId } from '@/core/permissions/moduleIds'
import type { Permission } from '@/core/permissions/permission.types'

export type DashboardAccessKey = 'events' | 'finance' | 'members' | 'approvals'

/**
 * The permission each group of dashboard cards needs, on any one of its modules; one place to
 * correct the table. Fund Groups and Fund Collection are granted separately from Finance.
 */
export const DASHBOARD_PERMISSIONS: Record<
  DashboardAccessKey,
  { moduleIds: ModuleId[]; permission: Permission }
> = {
  events: { moduleIds: [MODULE_IDS.Events], permission: 'READ' },
  finance: {
    moduleIds: [MODULE_IDS.Finance, MODULE_IDS.FundGroups, MODULE_IDS.FundCollection],
    permission: 'READ',
  },
  members: { moduleIds: [MODULE_IDS.RolesAndAccess], permission: 'READ' },
  approvals: { moduleIds: [MODULE_IDS.Approvals], permission: 'APPROVEREJECT' },
}

/** Tournaments have no backend yet: data only in mock mode, Coming Soon otherwise */
export const isTournamentsEnabled = (): boolean => import.meta.env.VITE_USE_MOCK_API === 'true'

/** Recent Activity card size: the request passes this as `limit` */
export const DASHBOARD_ACTIVITY_LIMIT = 5
