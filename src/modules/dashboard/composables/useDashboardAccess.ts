import { computed, type ComputedRef } from 'vue'
import { canPerformAction } from '@/core/permissions/permissionChecker'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { isOnlyNormalUser } from '@/shared/utils/roleBadge'
import {
  DASHBOARD_PERMISSIONS,
  isTournamentsEnabled,
  type DashboardAccessKey,
} from '../config/dashboardConfig'
import type { WidgetKey } from '../types/dashboard.types'

export interface DashboardAccess {
  can: Record<DashboardAccessKey, ComputedRef<boolean>>
  /** Recent Activity is for everyone but users whose only role is Normal User */
  canSeeActivity: ComputedRef<boolean>
  /** Widgets to request: hidden ones are never fetched */
  widgets: ComputedRef<WidgetKey[]>
}

/**
 * Which cards the user's module permissions allow. Recent Activity goes by role instead, and
 * Tournaments show to everyone who can open the dashboard.
 */
export function useDashboardAccess(): DashboardAccess {
  const can = Object.fromEntries(
    (Object.keys(DASHBOARD_PERMISSIONS) as DashboardAccessKey[]).map((key) => {
      const { moduleIds, permission } = DASHBOARD_PERMISSIONS[key]
      return [key, computed(() => moduleIds.some((id) => canPerformAction(id, permission)))]
    }),
  ) as DashboardAccess['can']

  const permissionStore = usePermissionStore()
  const canSeeActivity = computed(() => !isOnlyNormalUser(permissionStore.userRoles))

  const widgets = computed<WidgetKey[]>(() => {
    const keys: WidgetKey[] = []
    if (canSeeActivity.value) keys.push('activities')
    // The key figures share one request, so any visible one needs it
    if (Object.values(can).some((allowed) => allowed.value)) keys.push('summary')
    if (can.events.value) keys.push('events')
    if (can.finance.value) keys.push('finance')
    if (isTournamentsEnabled()) keys.push('tournaments')
    return keys
  })

  return { can, canSeeActivity, widgets }
}
