import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import {
  hasModuleAccess,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  canPerformAction,
  hasEffectiveModuleAccess,
  isModuleActiveInCatalog,
} from '@/core/permissions/permissionChecker'
import type { UserPermission, Permission } from '@/core/permissions/permission.types'

describe('Permission Checker Utilities', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const mockPermissions: UserPermission[] = [
    {
      role: 'Admin',
      module: 'Events',
      moduleId: MODULE_IDS.Events,
      permissions: ['READ', 'CREATE', 'UPDATE'],
    },
    { role: 'Admin', module: 'Finance', moduleId: MODULE_IDS.Finance, permissions: ['READ'] },
  ]

  describe('hasModuleAccess', () => {
    it('returns true if user has access to module', () => {
      usePermissionStore().setPermissions(mockPermissions)
      expect(hasModuleAccess(MODULE_IDS.Events)).toBe(true)
    })

    it('returns false if user does not have access to module', () => {
      usePermissionStore().setPermissions(mockPermissions)
      expect(hasModuleAccess(MODULE_IDS.Settings)).toBe(false)
    })
  })

  describe('hasPermission', () => {
    it('returns true if user has specific permission in module', () => {
      usePermissionStore().setPermissions(mockPermissions)
      expect(hasPermission(MODULE_IDS.Events, 'CREATE')).toBe(true)
    })

    it('returns false if user lacks specific permission in module', () => {
      usePermissionStore().setPermissions(mockPermissions)
      expect(hasPermission(MODULE_IDS.Events, 'DELETE')).toBe(false)
    })

    it('matches permissions regardless of casing', () => {
      usePermissionStore().setPermissions([
        {
          role: 'Staff',
          module: 'Roles and Access',
          moduleId: MODULE_IDS.RolesAndAccess,
          permissions: ['Create', 'Read'] as unknown as Permission[],
        },
      ])
      expect(hasPermission(MODULE_IDS.RolesAndAccess, 'CREATE')).toBe(true)
      expect(hasPermission(MODULE_IDS.RolesAndAccess, 'READ')).toBe(true)
    })

    it('treats any assigned action as Read access', () => {
      usePermissionStore().setPermissions([
        { role: 'Admin', module: 'Events', moduleId: MODULE_IDS.Events, permissions: ['UPDATE'] },
      ])
      expect(hasPermission(MODULE_IDS.Events, 'READ')).toBe(true)
    })
  })

  describe('hasAnyPermission / hasAllPermissions', () => {
    it('checks any and all of several permissions', () => {
      usePermissionStore().setPermissions(mockPermissions)
      expect(hasAnyPermission(MODULE_IDS.Events, ['DELETE', 'CREATE'])).toBe(true)
      expect(hasAnyPermission(MODULE_IDS.Finance, ['CREATE', 'UPDATE'])).toBe(false)
      expect(hasAllPermissions(MODULE_IDS.Events, ['READ', 'CREATE'])).toBe(true)
      expect(hasAllPermissions(MODULE_IDS.Events, ['READ', 'DELETE'])).toBe(false)
    })
  })

  describe('canPerformAction', () => {
    it('returns true only for an explicitly granted action', () => {
      usePermissionStore().setPermissions([
        {
          role: 'NormalUser',
          module: 'Events',
          moduleId: MODULE_IDS.Events,
          permissions: ['READ'],
        },
      ])
      expect(canPerformAction(MODULE_IDS.Events, 'READ')).toBe(true)
      expect(canPerformAction(MODULE_IDS.Events, 'CREATE')).toBe(false)
    })

    it('does not grant an action from a role name without a module grant', () => {
      usePermissionStore().setPermissions([
        {
          role: 'AdminHR',
          module: 'Roles and Access',
          moduleId: MODULE_IDS.RolesAndAccess,
          permissions: [],
        },
      ])
      expect(canPerformAction(MODULE_IDS.RolesAndAccess, 'CREATE')).toBe(false)
      expect(canPerformAction(MODULE_IDS.RolesAndAccess, 'MANAGE')).toBe(false)
    })

    it('returns true for any action when user has MANAGE on the module', () => {
      usePermissionStore().setPermissions([
        { role: 'Staff', module: 'Events', moduleId: MODULE_IDS.Events, permissions: ['MANAGE'] },
      ])
      expect(canPerformAction(MODULE_IDS.Events, 'UPDATE')).toBe(true)
    })
  })

  describe('ID-only matching', () => {
    it('ignores module names: a grant without the matching ID gives no access', () => {
      usePermissionStore().setPermissions([
        { role: 'Admin', module: 'GeneralSettings', permissions: ['READ'] },
        { role: 'Admin', module: 'Events', moduleId: '999', permissions: ['READ'] },
      ])
      expect(hasModuleAccess(MODULE_IDS.GeneralSettings)).toBe(false)
      expect(hasModuleAccess(MODULE_IDS.Events)).toBe(false)
    })

    it('grants Settings › General by ID whatever the backend calls it', () => {
      const store = usePermissionStore()
      store.setAvailableModules([
        { id: '1002', module: 'Settings', parentModuleId: null, isActive: true },
        { id: '17', module: 'General', parentModuleId: 1002, isActive: true },
      ])
      store.setPermissions([
        { role: 'Admin', module: 'General', moduleId: '17', permissions: ['READ'] },
      ])
      expect(hasEffectiveModuleAccess(MODULE_IDS.GeneralSettings)).toBe(true)
    })

    it('resolves a name-only grant to its ID through the backend catalog', () => {
      const store = usePermissionStore()
      store.setAvailableModules([
        { id: '13', module: 'Fund Groups', parentModuleId: 6, isActive: true },
      ])
      store.setPermissions([{ role: 'Treasurer', module: 'Fund Groups', permissions: ['READ'] }])
      expect(hasEffectiveModuleAccess(MODULE_IDS.FundGroups)).toBe(true)
    })
  })

  describe('hierarchical & catalog module checks', () => {
    it('does not infer child access from a parent permission', () => {
      const store = usePermissionStore()
      store.setAvailableModules([
        { id: '6', module: 'Finance', isActive: true },
        { id: '14', module: 'Fund Collection', parentModuleId: 6, isActive: true },
      ])
      store.setPermissions([
        { role: 'Treasurer', module: 'Finance', moduleId: '6', permissions: ['READ'] },
      ])
      expect(hasEffectiveModuleAccess(MODULE_IDS.FundCollection)).toBe(false)
      expect(hasEffectiveModuleAccess(MODULE_IDS.Finance)).toBe(true)
    })

    it('blocks access when a module is missing or inactive in a loaded catalog', () => {
      const store = usePermissionStore()
      store.setAvailableModules([
        { id: '1', module: 'Dashboard', isActive: true },
        { id: '4', module: 'Committee', isActive: false },
      ])
      store.setPermissions([
        { role: 'Admin', module: 'Events', moduleId: '3', permissions: ['READ'] },
        { role: 'Admin', module: 'Dashboard', moduleId: '1', permissions: ['READ'] },
        { role: 'Admin', module: 'Committee', moduleId: '4', permissions: ['READ'] },
      ])
      expect(isModuleActiveInCatalog(MODULE_IDS.Dashboard)).toBe(true)
      expect(isModuleActiveInCatalog(MODULE_IDS.Events)).toBe(false)
      expect(hasEffectiveModuleAccess(MODULE_IDS.Events)).toBe(false)
      expect(hasEffectiveModuleAccess(MODULE_IDS.Committee)).toBe(false)
      expect(canPerformAction(MODULE_IDS.Committee, 'READ')).toBe(false)
      expect(hasEffectiveModuleAccess(MODULE_IDS.Dashboard)).toBe(true)
    })

    it('treats every module as active before the catalog loads', () => {
      usePermissionStore().setPermissions(mockPermissions)
      expect(isModuleActiveInCatalog(MODULE_IDS.Events)).toBe(true)
      expect(hasEffectiveModuleAccess(MODULE_IDS.Events)).toBe(true)
    })
  })
})
