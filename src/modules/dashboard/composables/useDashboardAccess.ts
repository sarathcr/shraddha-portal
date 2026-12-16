import { computed, type ComputedRef } from 'vue'
import { canPerformAction } from '@/core/permissions/permissionChecker'
import type { Permission } from '@/core/permissions/permission.types'
import { DASHBOARD_PERMISSIONS, isTournamentsEnabled } from '../config/dashboardPermissions'
import type { DashboardAccessKey } from '../config/dashboardPermissions'
import type { WidgetKey } from '../types/dashboard.types'

export interface DashboardAccess {
  can: Record<DashboardAccessKey, ComputedRef<boolean>>
  /** True when the user has at least one dashboard permission */
  hasAny: ComputedRef<boolean>
  /** Widgets to request: hidden ones are never fetched */
  widgets: ComputedRef<WidgetKey[]>
}

export function useDashboardAccess(): DashboardAccess {
  const can = Object.fromEntries(
    (Object.keys(DASHBOARD_PERMISSIONS) as DashboardAccessKey[]).map((key) => {
      const { moduleId, permission } = DASHBOARD_PERMISSIONS[key]
      return [key, computed(() => canPerformAction(moduleId, permission as Permission))]
    }),
  ) as DashboardAccess['can']

  const hasAny = computed(() => Object.values(can).some((flag) => flag.value))

  const widgets = computed<WidgetKey[]>(() => {
    if (!hasAny.value) return []
    const keys: WidgetKey[] = ['activities']
    if (can.events.value || can.finance.value || can.members.value || can.approvals.value)
      keys.push('summary')
    if (can.events.value) keys.push('events')
    if (can.finance.value) keys.push('finance')
    if (isTournamentsEnabled()) keys.push('tournaments')
    return keys
  })

  return { can, hasAny, widgets }
}
