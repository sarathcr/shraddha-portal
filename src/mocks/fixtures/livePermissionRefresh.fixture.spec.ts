import { describe, expect, it } from 'vitest'
import {
  livePermissionRefreshUpdatedGrants,
  mockLivePermissionsResponse,
  mockPermissionsChangedError,
  mockUpdatedMenuResponse,
} from './livePermissionRefresh.fixture'
import { mockModules } from './modules.fixture'

const catalogNames = new Set(mockModules.map((module) => module.module))

describe('live permission refresh fixtures', () => {
  it('matches the 487051 /auth/permissions 200 body field for field', () => {
    expect(Object.keys(mockLivePermissionsResponse).sort()).toEqual(
      ['accessToken', 'permissionVersion', 'permissions', 'roles', 'userId'].sort(),
    )
    expect(mockLivePermissionsResponse).toMatchObject({
      userId: expect.any(Number),
      roles: ['Member'],
      permissionVersion: expect.any(Number),
      accessToken: expect.stringMatching(/\S/),
    })
    for (const entry of mockLivePermissionsResponse.permissions) {
      expect(Object.keys(entry).sort()).toEqual(['actions', 'module'])
      expect(entry.actions.length).toBeGreaterThan(0)
    }
  })

  it('uses module names from the canonical module catalog', () => {
    for (const { module } of mockLivePermissionsResponse.permissions) {
      expect(catalogNames.has(module)).toBe(true)
    }
    for (const grant of livePermissionRefreshUpdatedGrants[0]!.modulePermissions) {
      const catalogEntry = mockModules.find((module) => module.id === grant.moduleId)
      expect(catalogEntry?.module).toBe(grant.module)
      expect(catalogEntry?.parentModuleId ?? null).toBe(grant.parentModuleId)
    }
  })

  it('matches the 487051 PERMISSIONS_CHANGED 403 body exactly', () => {
    expect(mockPermissionsChangedError).toEqual({
      statusCode: 403,
      errorCode: 'PERMISSIONS_CHANGED',
      businessError: 4031,
      message: 'User permissions have changed. Please refresh permissions.',
    })
  })

  it('serves the updated grants in the /menu shape with module identity and scope', () => {
    expect(mockUpdatedMenuResponse).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ moduleId: '3', module: 'Events', read: true, create: true }),
        expect.objectContaining({ moduleId: '4', module: 'Committee', read: true, delete: false }),
        expect.objectContaining({ moduleId: '14', parentModuleId: 6 }),
      ]),
    )
    expect(mockUpdatedMenuResponse.some((item) => item.module === 'FundGroup')).toBe(false)
  })
})
