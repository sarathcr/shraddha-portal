import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/core/auth/authStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import {
  frontendAccessControlFixtures,
  frontendAccessControlModules,
} from '@/mocks/fixtures/frontendAccessControl.fixture'
import router, { enforceCurrentRouteAccess, getDefaultAuthorizedRoute } from './index'
import { canAccessRoute } from './routeAccess'
import { MODULE_IDS } from '@/core/permissions/moduleIds'

describe('direct route permission enforcement', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAuthStore().setTokens('access-token', 'refresh-token')
    usePermissionStore().setAvailableModules(frontendAccessControlModules)
  })

  it('renders a directly opened route when its exact module is granted', async () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.selectedModule)
    await router.push('/events')
    expect(router.currentRoute.value.path).toBe('/events')
  })

  it('redirects a directly opened child route when only its parent is granted', async () => {
    usePermissionStore().setPermissions([
      { role: 'Staff', moduleId: '6', module: 'Finance', permissions: ['READ'] },
    ])
    await router.push('/admin/finance/fund-groups')

    expect(router.currentRoute.value.path).toBe('/admin/finance')
    expect(router.currentRoute.value.matched.at(-1)?.meta.moduleId).toBe(MODULE_IDS.Finance)
  })

  it('opens /activities with Dashboard READ and redirects without it', async () => {
    usePermissionStore().setPermissions([
      { role: 'Staff', moduleId: '1', module: 'Dashboard', permissions: ['READ'] },
    ])
    await router.push('/activities')
    expect(router.currentRoute.value.path).toBe('/activities')

    usePermissionStore().setPermissions([
      { role: 'Staff', moduleId: '3', module: 'Events', permissions: ['READ'] },
    ])
    await router.push('/dashboard')
    await router.push('/activities')
    expect(router.currentRoute.value.path).not.toBe('/activities')
  })

  it('closes /activities to a user whose only role is Normal User', async () => {
    const dashboard = { moduleId: '1', module: 'Dashboard', permissions: ['READ'] }
    usePermissionStore().setPermissions([{ role: 'Normal User', ...dashboard }])
    await router.push('/dashboard')
    await router.push('/activities')
    expect(router.currentRoute.value.path).toBe('/dashboard')

    usePermissionStore().setPermissions([
      { role: 'Normal User', ...dashboard },
      { role: 'President', ...dashboard },
    ])
    await router.push('/activities')
    expect(router.currentRoute.value.path).toBe('/activities')
  })

  it('opens Birthday only with its own module granted', async () => {
    usePermissionStore().setPermissions([
      { role: 'Staff', moduleId: '7', module: 'Birthday Events', permissions: ['READ'] },
    ])
    await router.push('/birthday')
    expect(router.currentRoute.value.path).toBe('/birthday')
    expect(getDefaultAuthorizedRoute()).toBe('/admin/birthday')

    usePermissionStore().setPermissions(frontendAccessControlFixtures.selectedModule)
    await router.push('/events')
    await router.push('/birthday')
    expect(router.currentRoute.value.path).not.toBe('/birthday')
  })

  it('sends an unauthenticated visitor of /activities to /login', async () => {
    useAuthStore().clearTokens()
    await router.push('/activities')
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('allows a directly opened submodule route when that exact submodule is granted', async () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.restrictedSubmodule)
    await router.push('/admin/finance/fund-groups')
    expect(router.currentRoute.value.path).toBe('/admin/finance/fund-groups')
  })

  it('opens the Finance landing page for a Finance root grant without granting child pages', async () => {
    usePermissionStore().setPermissions([
      { role: 'Treasurer', moduleId: '6', module: 'Finance', permissions: ['READ'] },
    ])

    expect(getDefaultAuthorizedRoute()).toBe('/admin/finance')
    await router.push('/admin/finance')
    expect(router.currentRoute.value.path).toBe('/admin/finance')
    expect(router.currentRoute.value.meta.moduleId).toBe(MODULE_IDS.Finance)
  })
})

describe('current route re-check after a permission refresh', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAuthStore().setTokens('access-token', 'refresh-token')
    usePermissionStore().setAvailableModules(frontendAccessControlModules)
  })

  it('canAccessRoute applies the guard rules: module meta, submodule scope and open routes', () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.restrictedSubmodule)
    expect(canAccessRoute({ meta: { moduleId: MODULE_IDS.FundGroups } })).toBe(true)
    expect(canAccessRoute({ meta: { moduleId: MODULE_IDS.FundCollection } })).toBe(false)
    expect(canAccessRoute({ meta: { requiresAuth: true } })).toBe(true)
  })

  it('keeps the user on the current route when access remains', async () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.changedPermissionBefore)
    await router.push('/events')

    usePermissionStore().setPermissions(frontendAccessControlFixtures.changedPermissionAfter)
    enforceCurrentRouteAccess()
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/events')
  })

  it('replaces a route the refresh revoked with the default authorized route', async () => {
    usePermissionStore().setPermissions([
      ...frontendAccessControlFixtures.restrictedSubmodule,
      ...frontendAccessControlFixtures.selectedModule,
    ])
    await router.push('/admin/finance/fund-groups')
    const historyLength = window.history.length

    usePermissionStore().setPermissions(frontendAccessControlFixtures.selectedModule)
    enforceCurrentRouteAccess()
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/admin/events')
    expect(window.history.length).toBe(historyLength)
  })

  it('hands a session whose grants were all revoked to the guard, which opens /login', async () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.selectedModule)
    await router.push('/events')
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    usePermissionStore().setPermissions(frontendAccessControlFixtures.noPermission)
    enforceCurrentRouteAccess()

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/login'))
    expect(useAuthStore().accessToken).toBeNull()
  })

  it('sends a session signed out by another tab to /login', async () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.selectedModule)
    await router.push('/profile')

    useAuthStore().clearTokens()
    usePermissionStore().clearPermissions()
    enforceCurrentRouteAccess()

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/login'))
  })

  it('leaves public routes alone', async () => {
    useAuthStore().clearTokens()
    await router.push('/forgot-password')

    enforceCurrentRouteAccess()
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/forgot-password')
  })
})
