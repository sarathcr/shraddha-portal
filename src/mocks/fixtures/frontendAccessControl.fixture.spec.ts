import { describe, expect, it } from 'vitest'
import {
  frontendAccessControlFixtures as fixtures,
  frontendAccessControlModules,
  toBackendMenuFixture,
} from './frontendAccessControl.fixture'
import { MODULE_IDS } from '@/core/permissions/moduleIds'

const grants = (profile: keyof typeof fixtures) => fixtures[profile][0]!.modulePermissions

describe('frontend access-control contract fixtures', () => {
  it('mirrors the backend module catalog, with IDs matching MODULE_IDS', () => {
    const catalogIds = frontendAccessControlModules.map(({ id }) => id).sort()
    expect(catalogIds).toEqual(Object.values(MODULE_IDS).sort())
    expect(frontendAccessControlModules).toContainEqual(
      expect.objectContaining({ id: '17', module: 'General', parentModuleId: 1002 }),
    )
  })

  it('covers full, selected-module, restricted-submodule, view-only and partial-action grants', () => {
    const full = grants('fullAccess')
    expect(full).toHaveLength(frontendAccessControlModules.length)
    expect(
      full.every((grant) =>
        ['READ', 'CREATE', 'UPDATE', 'DELETE', 'APPROVEREJECT', 'MANAGE'].every((key) =>
          grant.permissions.some((permission) => permission.permission.toUpperCase() === key),
        ),
      ),
    ).toBe(true)

    expect(grants('selectedModule').map(({ module }) => module)).toEqual(['Events'])
    expect(grants('restrictedSubmodule')).toMatchObject([
      { moduleId: '13', module: 'Fund Groups', parentModuleId: 6 },
    ])
    expect(grants('viewOnly')[0]?.permissions.map(({ permission }) => permission)).toEqual(['Read'])
    expect(grants('partialAction')[0]?.permissions.map(({ permission }) => permission)).toEqual([
      'Read',
      'Create',
    ])
    expect(grants('noPermission')).toEqual([])
  })

  it('models permission refresh and preserves backend keys in the menu response', () => {
    expect(
      grants('changedPermissionBefore')[0]?.permissions.map(({ permission }) => permission),
    ).toEqual(['Read', 'Create', 'Update'])
    expect(
      grants('changedPermissionAfter')[0]?.permissions.map(({ permission }) => permission),
    ).toEqual(['Read'])

    const menu = toBackendMenuFixture(fixtures.fullAccess)
    expect(menu.find((item) => item.module === 'Approvals')).toMatchObject({
      moduleId: '5',
      parentModuleId: null,
      read: true,
      create: true,
      update: true,
      delete: true,
      permissions: expect.arrayContaining(['APPROVEREJECT', 'MANAGE']),
    })
  })
})
