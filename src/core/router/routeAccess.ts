import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { hasEffectiveModuleAccess } from '@/core/permissions/permissionChecker'
import type { CustomRouteMeta } from './routeTypes'

/**
 * The route guard's module check: a route with `moduleId` meta is open only when the session has
 * effective access to that module. Routes without `moduleId` are open.
 */
export function canAccessRoute(route: Pick<RouteLocationNormalizedLoaded, 'meta'>): boolean {
  const { moduleId } = (route.meta ?? {}) as Partial<CustomRouteMeta>
  return !moduleId || hasEffectiveModuleAccess(moduleId)
}
