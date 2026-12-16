import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { useAuthStore } from '@/core/auth/authStore'
import { frontendAccessControlModules } from '@/mocks/fixtures/frontendAccessControl.fixture'
import type { UserPermission } from '@/core/permissions/permission.types'

const apiGet = vi.hoisted(() => vi.fn())
vi.mock('@/api/httpClient', () => ({ createApi: () => ({ get: apiGet }) }))

describe('Permission Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('normalizes nested modulePermissions from login response correctly', () => {
    const store = usePermissionStore()
    const nestedData = [
      {
        roleId: '1',
        role: 'Admin',
        modulePermissions: [
          {
            moduleId: 'm1',
            module: 'Dashboard',
            permissions: [{ permissionId: 'p1', permission: 'READ' }],
          },
          {
            moduleId: 'm2',
            module: 'Events',
            permissions: [
              { permissionId: 'p2', permission: 'READ' },
              { permissionId: 'p3', permission: 'CREATE' },
            ],
          },
        ],
      },
    ]

    store.setPermissions(nestedData)

    expect(store.userPermissions).toHaveLength(2)
    expect(store.userPermissions[0]).toEqual({
      role: 'Admin',
      module: 'Dashboard',
      moduleId: 'm1',
      permissions: ['READ'],
    })
    expect(store.userPermissions[1]).toEqual({
      role: 'Admin',
      module: 'Events',
      moduleId: 'm2',
      permissions: ['READ', 'CREATE'],
    })
  })

  it('resolves module-ID-only login grants through the catalog', () => {
    const store = usePermissionStore()
    store.setAvailableModules(frontendAccessControlModules)

    store.setPermissions([
      {
        roleId: 'role-treasurer',
        role: 'Treasurer',
        modulePermissions: [
          {
            moduleId: '13',
            permissions: [{ permissionId: 'permission-read', permission: 'READ' }],
          },
        ],
      },
    ])

    expect(store.userPermissions).toEqual([
      {
        role: 'Treasurer',
        module: 'Fund Groups',
        moduleId: '13',
        parentModuleId: 6,
        permissions: ['READ'],
      },
    ])
  })

  it('sets flat UserPermission array correctly', () => {
    const store = usePermissionStore()
    const flatData = [
      {
        role: 'Admin',
        module: 'Finance',
        permissions: ['READ'],
      },
    ]

    store.setPermissions(flatData as unknown as UserPermission[])

    expect(store.userPermissions).toEqual([
      {
        role: 'Admin',
        module: 'Finance',
        permissions: ['READ'],
      },
    ])
  })

  it('normalizes menu item booleans correctly', () => {
    const store = usePermissionStore()
    const menuData = [
      {
        roleId: '1',
        role: 'Staff',
        moduleId: 'm1',
        module: 'Committee',
        read: true,
        create: false,
        update: true,
        delete: false,
      },
    ]

    store.setPermissions(menuData)

    expect(store.userPermissions).toEqual([
      {
        role: 'Staff',
        module: 'Committee',
        moduleId: 'm1',
        permissions: ['READ', 'UPDATE'],
      },
    ])
  })

  it('preserves parent scope and all backend permission keys case-insensitively', () => {
    const store = usePermissionStore()
    store.setPermissions([
      {
        role: 'Staff',
        modulePermissions: [
          {
            moduleId: 1003,
            module: 'FundCollection',
            parentModuleId: 6,
            permissions: [
              { permissionId: 'p1', permission: 'rEaD' },
              { permissionId: 'p2', permission: 'Approve_Reject' },
              { permissionId: 'p3', permission: 'manage' },
            ],
          },
        ],
      },
    ])

    expect(store.userPermissions).toEqual([
      {
        role: 'Staff',
        module: 'FundCollection',
        moduleId: '1003',
        parentModuleId: 6,
        permissions: ['READ', 'APPROVEREJECT', 'MANAGE'],
      },
    ])
  })

  it('retains approval and manage keys alongside legacy menu booleans', () => {
    const store = usePermissionStore()
    store.setPermissions([
      {
        role: 'Staff',
        moduleId: '5',
        module: 'Approvals',
        read: true,
        create: false,
        update: false,
        delete: false,
        permissions: ['ApproveReject', 'Manage'],
      },
    ])

    expect(store.userPermissions[0]?.permissions).toEqual(['APPROVEREJECT', 'MANAGE', 'READ'])
  })

  it('clears permissions correctly', () => {
    const store = usePermissionStore()
    store.setPermissions([
      {
        role: 'Admin',
        module: 'Dashboard',
        permissions: ['READ'],
      },
    ] as unknown as UserPermission[])

    expect(store.userPermissions).toHaveLength(1)
    store.clearPermissions()
    expect(store.userPermissions).toHaveLength(0)
  })

  it('stores availableModules and computes moduleIdToNameMap correctly', () => {
    const store = usePermissionStore()
    expect(store.moduleIdToNameMap).toEqual({})

    store.setAvailableModules([
      { id: 'mod-1', module: 'RolesAndAccess' },
      { id: 'mod-2', module: 'Events' },
    ])

    expect(store.availableModules).toHaveLength(2)
    expect(store.moduleIdToNameMap).toEqual({
      'mod-1': 'RolesAndAccess',
      'mod-2': 'Events',
    })

    store.clearPermissions()
    expect(store.availableModules).toHaveLength(0)
    expect(store.moduleIdToNameMap).toEqual({})
  })

  it('does not synthesize grants for privileged role names', () => {
    const store = usePermissionStore()
    store.setPermissions([
      { role: 'Admin', module: 'Dashboard', permissions: ['READ'] },
      { role: 'AdminHR', module: 'Events', permissions: [] },
      { role: 'President', module: 'Committee', permissions: [] },
      { role: 'Director', module: 'Finance', permissions: [] },
    ])

    expect(store.userPermissions).toEqual([
      { role: 'Admin', module: 'Dashboard', permissions: ['READ'] },
      { role: 'AdminHR', module: 'Events', permissions: [] },
      { role: 'President', module: 'Committee', permissions: [] },
      { role: 'Director', module: 'Finance', permissions: [] },
    ])
  })

  describe('refreshUserPermissions', () => {
    const menu = [
      {
        roleId: '2',
        role: 'Manager',
        moduleId: '7',
        module: 'Event Types',
        read: true,
        create: true,
        update: false,
        delete: false,
      },
    ]
    const catalog = [
      { id: '1002', module: 'Settings', parentModuleId: null },
      { id: '7', module: 'EventTypes', parentModuleId: 1002 },
    ]

    beforeEach(() => {
      apiGet.mockReset()
      apiGet.mockImplementation((url: string) =>
        Promise.resolve(url === '/menu' ? { data: menu } : { data: { data: catalog } }),
      )
    })

    it('replaces the session roles and permissions with the server state', async () => {
      useAuthStore().setTokens('token', 'refresh')
      const store = usePermissionStore()
      store.setPermissions([{ role: 'Admin', module: 'Dashboard', permissions: ['READ'] }])

      await expect(store.refreshUserPermissions()).resolves.toBe(true)

      expect(apiGet).toHaveBeenCalledWith('/menu')
      expect(store.userRoles).toEqual(['Manager'])
      expect(store.userRoles).not.toContain('Admin')
      expect(store.userPermissions).toEqual([
        {
          role: 'Manager',
          module: 'EventTypes',
          moduleId: '7',
          parentModuleId: 1002,
          permissions: ['READ', 'CREATE'],
        },
      ])
    })

    it('clears roles when the user no longer has any', async () => {
      useAuthStore().setTokens('token', 'refresh')
      apiGet.mockImplementation((url: string) =>
        Promise.resolve(url === '/menu' ? { data: [] } : { data: { data: catalog } }),
      )
      const store = usePermissionStore()
      store.setPermissions([{ role: 'Admin', module: 'Dashboard', permissions: ['READ'] }])

      await store.refreshUserPermissions()

      expect(store.userPermissions).toEqual([])
      expect(store.userRoles).toEqual([])
    })

    it('keeps the current permissions when the request fails', async () => {
      useAuthStore().setTokens('token', 'refresh')
      apiGet.mockRejectedValue(new Error('offline'))
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      const store = usePermissionStore()
      store.setPermissions([{ role: 'Admin', module: 'Dashboard', permissions: ['READ'] }])

      await expect(store.refreshUserPermissions()).resolves.toBe(false)
      expect(store.userRoles).toEqual(['Admin'])
    })

    it('adds a newly granted permission and applies roles from the refresh payload', async () => {
      useAuthStore().setTokens('token', 'refresh')
      apiGet.mockImplementation((url: string) =>
        Promise.resolve(
          url === '/menu' ? { data: [{ ...menu[0], update: true }] } : { data: { data: catalog } },
        ),
      )
      const store = usePermissionStore()
      store.setPermissions([{ role: 'Manager', module: 'EventTypes', permissions: ['READ'] }])

      await expect(store.refreshUserPermissions(['Member'])).resolves.toBe(true)

      expect(store.userPermissions[0]?.permissions).toEqual(['READ', 'CREATE', 'UPDATE'])
      expect(store.userRoles).toEqual(['Member'])
    })

    it('removes a revoked permission', async () => {
      useAuthStore().setTokens('token', 'refresh')
      apiGet.mockImplementation((url: string) =>
        Promise.resolve(
          url === '/menu' ? { data: [{ ...menu[0], create: false }] } : { data: { data: catalog } },
        ),
      )
      const store = usePermissionStore()
      store.setPermissions([
        { role: 'Manager', module: 'EventTypes', permissions: ['READ', 'CREATE'] },
      ])

      await store.refreshUserPermissions()

      expect(store.userPermissions[0]?.permissions).toEqual(['READ'])
    })

    it('replaces the module catalog together with the grants', async () => {
      useAuthStore().setTokens('token', 'refresh')
      const store = usePermissionStore()
      store.setAvailableModules([{ id: '99', module: 'Old', parentModuleId: null }])

      await store.refreshUserPermissions()

      expect(apiGet).toHaveBeenCalledWith('/modules')
      expect(store.availableModules).toEqual(catalog)
    })

    it.each([
      ['/menu', '/modules'],
      ['/modules', '/menu'],
    ])('keeps the previous grants, roles and catalog when %s fails', async (failing) => {
      useAuthStore().setTokens('token', 'refresh')
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      apiGet.mockImplementation((url: string) =>
        url === failing
          ? Promise.reject(new Error('offline'))
          : Promise.resolve(url === '/menu' ? { data: menu } : { data: { data: catalog } }),
      )
      const store = usePermissionStore()
      const previousCatalog = [{ id: '99', module: 'Old', parentModuleId: null }]
      store.setAvailableModules(previousCatalog)
      store.setPermissions([{ role: 'Admin', module: 'Dashboard', permissions: ['READ'] }])
      const previousGrants = store.userPermissions

      await expect(store.refreshUserPermissions(['Member'])).resolves.toBe(false)

      expect(store.userPermissions).toEqual(previousGrants)
      expect(store.userRoles).toEqual(['Admin'])
      expect(store.availableModules).toEqual(previousCatalog)
    })

    it('applies nothing when the catalog response is malformed', async () => {
      useAuthStore().setTokens('token', 'refresh')
      apiGet.mockImplementation((url: string) =>
        Promise.resolve(url === '/menu' ? { data: menu } : { data: {} }),
      )
      const store = usePermissionStore()
      store.setPermissions([{ role: 'Admin', module: 'Dashboard', permissions: ['READ'] }])

      await expect(store.refreshUserPermissions()).resolves.toBe(false)
      expect(store.userRoles).toEqual(['Admin'])
    })

    it('does nothing when signed out', async () => {
      await expect(usePermissionStore().refreshUserPermissions()).resolves.toBe(false)
      expect(apiGet).not.toHaveBeenCalled()
    })
  })
})
