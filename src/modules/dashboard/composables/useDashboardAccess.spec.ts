import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { useDashboardAccess } from './useDashboardAccess'

const granted = vi.hoisted(() => ({ set: new Set<string>() }))
const session = vi.hoisted(() => ({ userRoles: ['Staff'] }))
vi.mock('@/core/permissions/permissionStore', () => ({ usePermissionStore: () => session }))
vi.mock('@/core/permissions/permissionChecker', () => ({
  canPerformAction: (moduleId: string, permission: string) =>
    granted.set.has(`${moduleId}:${permission}`),
}))

const widgetsFor = (...grants: string[]) => {
  granted.set = new Set(grants)
  return [...useDashboardAccess().widgets.value].sort()
}

beforeEach(() => {
  session.userRoles = ['Staff']
  vi.stubEnv('VITE_USE_MOCK_API', 'false')
})
afterEach(() => vi.unstubAllEnvs())

describe('useDashboardAccess', () => {
  it('requests only the activities without any module permission', () => {
    expect(widgetsFor()).toEqual(['activities'])
  })

  it.each([
    [`${MODULE_IDS.Events}:READ`, ['activities', 'events', 'summary']],
    [`${MODULE_IDS.Finance}:READ`, ['activities', 'finance', 'summary']],
    [`${MODULE_IDS.FundGroups}:READ`, ['activities', 'finance', 'summary']],
    [`${MODULE_IDS.FundCollection}:READ`, ['activities', 'finance', 'summary']],
    [`${MODULE_IDS.RolesAndAccess}:READ`, ['activities', 'summary']],
    [`${MODULE_IDS.Approvals}:APPROVEREJECT`, ['activities', 'summary']],
    [`${MODULE_IDS.Committee}:READ`, ['activities']],
  ])('maps %s to its widgets', (grant, widgets) => {
    expect(widgetsFor(grant)).toEqual(widgets)
  })

  it('leaves the activities out for a user who is only a Normal User', () => {
    session.userRoles = ['Normal User']
    expect(widgetsFor()).toEqual([])
    session.userRoles = ['Normal User', 'President']
    expect(widgetsFor()).toEqual(['activities'])
  })

  it('requests tournaments only when they are enabled', () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'true')
    expect(widgetsFor()).toContain('tournaments')
  })
})
