import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { hasEffectiveModuleAccess } from '@/core/permissions/permissionChecker'
import type { CustomRouteMeta, CustomRouteRecordRaw } from './routeTypes'
import { financeRoutes } from './financeRoutes'
import type { ModuleId } from '@/core/permissions/moduleIds'
import { canAccessRoute } from './routeAccess'
import { clearPersistedUserSession } from '@/core/auth/sessionStorage'

const routes: CustomRouteRecordRaw[] = [
  { path: '/', redirect: '/login' },

  {
    path: '/dashboard',
    component: () => import('@/core/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/modules/dashboard/views/DashboardView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Dashboard, permission: 'READ' },
      },
    ],
  },

  {
    path: '/activities',
    component: () => import('@/core/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'activities',
        component: () => import('@/modules/dashboard/views/ActivitiesView.vue'),
        meta: {
          requiresAuth: true,
          moduleId: MODULE_IDS.Dashboard,
          permission: 'READ',
          denyNormalUser: true,
        },
      },
    ],
  },

  { path: '/admin/dashboard', redirect: '/dashboard' },

  {
    path: '/login',
    name: 'login',
    component: () => import('@/modules/auth/views/LoginView.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/modules/auth/views/ForgotPasswordView.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/modules/auth/views/ResetPasswordView.vue'),
    meta: { requiresAuth: false },
  },

  {
    path: '/admin',
    component: () => import('@/core/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'roles',
        alias: '/roles',
        component: () => import('@/modules/roles/views/RolesView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.RolesAndAccess, permission: 'READ' },
      },
      {
        path: 'committe',
        alias: '/committee',
        component: () => import('@/modules/committee/views/CommitteeListView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Committee, permission: 'READ' },
      },
      {
        path: 'events/create',
        alias: '/events/create',
        component: () => import('@/modules/events/views/EventCreateView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Events, permission: 'CREATE' },
      },
      {
        path: 'events/:id/edit',
        alias: '/events/:id/edit',
        component: () => import('@/modules/events/views/EventEditView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Events, permission: 'UPDATE' },
      },
      {
        path: 'events/:id',
        alias: '/events/:id',
        component: () => import('@/modules/events/views/EventDetailView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Events, permission: 'READ' },
      },
      {
        path: 'events',
        alias: '/events',
        component: () => import('@/modules/events/views/EventsListView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Events, permission: 'READ' },
      },
      ...financeRoutes,
      {
        path: 'settings/event-types',
        alias: '/settings/event-types',
        component: () => import('@/modules/events/views/EventTypeListView.vue'),
        meta: {
          requiresAuth: true,
          moduleId: MODULE_IDS.EventTypes,
          permission: 'READ',
        },
      },
      {
        path: 'settings/request-types',
        alias: '/settings/request-types',
        component: () => import('@/modules/request-types/views/RequestTypeListView.vue'),
        meta: {
          requiresAuth: true,
          moduleId: MODULE_IDS.RequestTypes,
          permission: 'READ',
        },
      },
      {
        path: 'profile',
        alias: '/profile',
        component: () => import('@/modules/profile/views/ProfileView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'requests',
        alias: '/requests',
        component: () => import('@/modules/request-management/views/RequestListView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Requests, permission: 'READ' },
      },
      {
        path: 'requests/new',
        alias: '/requests/new',
        component: () => import('@/modules/request-management/views/RequestCreateView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Requests, permission: 'CREATE' },
      },
      {
        path: 'requests/:id',
        alias: '/requests/:id',
        component: () => import('@/modules/request-management/views/RequestDetailView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Requests, permission: 'READ' },
      },
      {
        path: 'requests/:id/edit',
        alias: '/requests/:id/edit',
        component: () => import('@/modules/request-management/views/RequestEditView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Requests, permission: 'UPDATE' },
      },
      {
        path: 'approvals',
        alias: '/approvals',
        component: () => import('@/modules/request-management/views/ApprovalListView.vue'),
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Approvals, permission: 'READ' },
      },
      {
        path: 'approvals/:id',
        alias: '/approvals/:id',
        component: () => import('@/modules/request-management/views/ApprovalDetailView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'birthday',
        alias: '/birthday',
        component: () => import('@/shared/views/ComingSoonView.vue'),
        props: { title: 'Birthday' },
        meta: { requiresAuth: true, moduleId: MODULE_IDS.BirthdayEvents, permission: 'READ' },
      },
      {
        path: 'feedbacks',
        alias: '/feedbacks',
        component: () => import('@/shared/views/ComingSoonView.vue'),
        props: { title: 'Feedbacks' },
        meta: { requiresAuth: true, moduleId: MODULE_IDS.Feedbacks, permission: 'READ' },
      },
      {
        path: 'meeting-minutes',
        alias: '/meeting-minutes',
        component: () => import('@/shared/views/ComingSoonView.vue'),
        props: { title: 'Meeting Minutes' },
        meta: { requiresAuth: true, moduleId: MODULE_IDS.MeetingMinutes, permission: 'READ' },
      },
    ],
  },

  { path: '/:pathMatch(.*)*', redirect: '/login' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: routes as RouteRecordRaw[],
})

const MODULE_ROUTES: Partial<Record<ModuleId, string>> = {
  [MODULE_IDS.Dashboard]: '/dashboard',
  [MODULE_IDS.RolesAndAccess]: '/admin/roles',
  [MODULE_IDS.Committee]: '/admin/committe',
  [MODULE_IDS.Events]: '/admin/events',
  [MODULE_IDS.Finance]: '/admin/finance',
  [MODULE_IDS.Requests]: '/admin/requests',
  [MODULE_IDS.Approvals]: '/admin/approvals',
  [MODULE_IDS.FundGroups]: '/admin/finance/fund-groups',
  [MODULE_IDS.FundCollection]: '/admin/finance/fund-collection',
  [MODULE_IDS.EventTypes]: '/admin/settings/event-types',
  [MODULE_IDS.RequestTypes]: '/admin/settings/request-types',
  [MODULE_IDS.GeneralSettings]: '/admin/settings/general',
  [MODULE_IDS.BirthdayEvents]: '/admin/birthday',
  [MODULE_IDS.Feedbacks]: '/admin/feedbacks',
  [MODULE_IDS.MeetingMinutes]: '/admin/meeting-minutes',
}

export function getDefaultAuthorizedRoute(): string {
  if (hasEffectiveModuleAccess(MODULE_IDS.Dashboard)) {
    return '/dashboard'
  }
  for (const [moduleId, route] of Object.entries(MODULE_ROUTES) as [ModuleId, string][]) {
    if (hasEffectiveModuleAccess(moduleId)) {
      return route
    }
  }
  return '/profile'
}

/**
 * Re-checks the route the user is already on, using the guard's own access check, e.g. after a
 * permission refresh or a change written by another tab. The guard only runs on navigation, so
 * this hands a lost route back to it: a signed-out or zero-grant session goes to `/login` (where
 * the guard clears it), and a denied route goes to the default authorized route.
 */
export function enforceCurrentRouteAccess(r = router): void {
  const current = r.currentRoute.value
  const meta = current.meta as CustomRouteMeta | undefined
  if (!meta?.requiresAuth) return

  if (!useAuthStore().accessToken || usePermissionStore().userPermissions.length === 0) {
    void r.replace('/login')
    return
  }
  if (canAccessRoute(current)) return

  const fallback = getDefaultAuthorizedRoute()
  if (current.path !== fallback) {
    void r.replace(fallback)
  }
}

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const permissionStore = usePermissionStore()
  const userIsLoggedIn = !!authStore.accessToken

  const meta = to.meta as unknown as CustomRouteMeta
  const { requiresAuth, moduleId } = meta

  // 1. Unauthenticated users trying to access protected routes -> send to /login
  if (requiresAuth && !userIsLoggedIn) {
    return next('/login')
  }

  // 2. If logged-in user has no permissions (e.g. stale/corrupted session):
  // Clear stale tokens and redirect to login so the user can re-authenticate cleanly
  if (userIsLoggedIn && permissionStore.userPermissions.length === 0) {
    console.warn('Session has no permissions loaded. Logging out and redirecting to login.')
    clearPersistedUserSession()
    return next('/login')
  }

  // 3. Logged-in user visiting /login -> redirect to default authorized route
  if (userIsLoggedIn && to.path === '/login') {
    const defaultRoute = getDefaultAuthorizedRoute()
    return next(defaultRoute)
  }

  // 4. Check module-specific access for authenticated user
  if (userIsLoggedIn && moduleId) {
    if (canAccessRoute(to)) {
      return next()
    }

    console.warn(`Access Denied: User has no access to module ${moduleId}.`)
    const fallbackRoute = getDefaultAuthorizedRoute()

    // Guard against infinite redirect loops if fallbackRoute matches the denied route
    if (to.path === fallbackRoute) {
      if (to.path !== '/profile') {
        return next('/profile')
      }
      clearPersistedUserSession()
      return next('/login')
    }

    return next(fallbackRoute)
  }

  next()
})

export default router
