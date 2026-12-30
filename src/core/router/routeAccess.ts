import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { hasEffectiveModuleAccess } from '@/core/permissions/permissionChecker'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { isOnlyNormalUser } from '@/shared/utils/roleBadge'
import type { CustomRouteMeta } from './routeTypes'

/**
 * The route guard's module check: a route with `moduleId` meta is open only when the session has
 * effective access to that module. Routes without `moduleId` are open. `denyNormalUser` also closes a
 * route to users whose only role is Normal User.
 */
export function canAccessRoute(route: Pick<RouteLocationNormalizedLoaded, 'meta'>): boolean {
  const { moduleId, denyNormalUser } = (route.meta ?? {}) as Partial<CustomRouteMeta>
  if (denyNormalUser && isOnlyNormalUser(usePermissionStore().userRoles)) return false
  return !moduleId || hasEffectiveModuleAccess(moduleId)
}
