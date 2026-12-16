import { describe, it, expect, vi, afterEach } from 'vitest'

const granted = vi.hoisted(() => ({ set: new Set<string>() }))
vi.mock('@/core/permissions/permissionChecker', () => ({
  // Grants are written as `Name:ACTION`; the checker receives module IDs
  canPerformAction: (moduleId: string, permission: string) =>
    granted.set.has(
      `${({ '2': 'RolesAndAccess', '3': 'Events', '4': 'Committee', '5': 'Approvals', '6': 'Finance' } as Record<string, string>)[moduleId]}:${permission}`,
    ),
}))

import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { useDashboardAccess } from './useDashboardAccess'
import { DASHBOARD_PERMISSIONS, isTournamentsEnabled } from '../config/dashboardPermissions'

const grant = (...perms: string[]): void => {
  granted.set = new Set(perms)
}

afterEach(() => vi.unstubAllEnvs())

describe('useDashboardAccess', () => {
  it('covers every row of the permission table', () => {
    expect(DASHBOARD_PERMISSIONS).toMatchObject({
      events: { moduleId: MODULE_IDS.Events, permission: 'READ' },
      finance: { moduleId: MODULE_IDS.Finance, permission: 'READ' },
      members: { moduleId: MODULE_IDS.RolesAndAccess, permission: 'READ' },
      committee: { moduleId: MODULE_IDS.Committee, permission: 'READ' },
      newEvent: { moduleId: MODULE_IDS.Events, permission: 'CREATE' },
      approvals: { moduleId: MODULE_IDS.Approvals, permission: 'APPROVEREJECT' },
    })
  })

  it('shows nothing and requests nothing without permissions', () => {
    grant()
    const { hasAny, widgets, can } = useDashboardAccess()
    expect(hasAny.value).toBe(false)
    expect(widgets.value).toEqual([])
    expect(can.events.value).toBe(false)
  })

  it('maps each permission to its widgets', () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false')
    grant('Events:READ')
    expect(useDashboardAccess().widgets.value.sort()).toEqual(['activities', 'events', 'summary'])
    grant('Finance:READ')
    expect(useDashboardAccess().widgets.value).toContain('finance')
    expect(useDashboardAccess().widgets.value).not.toContain('events')
    grant('Approvals:APPROVEREJECT')
    expect(useDashboardAccess().widgets.value).toContain('summary')
  })

  it('a quick-action-only permission does not request a summary', () => {
    grant('Committee:READ')
    const { hasAny, widgets } = useDashboardAccess()
    expect(hasAny.value).toBe(true)
    expect(widgets.value).not.toContain('summary')
  })

  it('requests tournaments only when the flag is true', () => {
    grant('Events:READ')
    vi.stubEnv('VITE_USE_MOCK_API', 'true')
    expect(isTournamentsEnabled()).toBe(true)
    expect(useDashboardAccess().widgets.value).toContain('tournaments')
    vi.stubEnv('VITE_USE_MOCK_API', 'false')
    expect(isTournamentsEnabled()).toBe(false)
    expect(useDashboardAccess().widgets.value).not.toContain('tournaments')
  })
})
