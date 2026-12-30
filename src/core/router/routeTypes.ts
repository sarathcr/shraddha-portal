import type { RouteMeta, RouteRecordRaw } from 'vue-router'
import type { ModuleId } from '@/core/permissions/moduleIds'
import type { Permission } from '@/core/permissions/permission.types'

export interface CustomRouteMeta extends RouteMeta {
  requiresAuth: boolean
  /** Backend module ID (`MODULE_IDS`) that controls this route */
  moduleId?: ModuleId
  permission?: Permission
  /** Closes the route to users whose only role is Normal User */
  denyNormalUser?: boolean
}

export interface CustomRouteRecordRaw extends Omit<
  RouteRecordRaw,
  'meta' | 'children' | 'component'
> {
  component?: RouteRecordRaw['component']
  meta?: CustomRouteMeta
  children?: CustomRouteRecordRaw[]
}
