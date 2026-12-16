import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import {
  frontendAccessControlFixtures,
  frontendAccessControlModules,
} from '@/mocks/fixtures/frontendAccessControl.fixture'
import { createMenuItems } from './sidebarMenuConfig'
import { filterMenuItems } from './useSidebarMenu'

const labels = (items: ReturnType<typeof filterMenuItems>) =>
  items.map((item) => [item.label, item.items?.map((child) => child.label)])

describe('sidebar access filtering', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const store = usePermissionStore()
    store.setAvailableModules(frontendAccessControlModules)
  })

  const menu = () => createMenuItems(() => false)

  it('shows only modules granted by the full permission fixture', () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.fullAccess)
    expect(labels(filterMenuItems(menu(), '/dashboard'))).toContainEqual([
      'Finance',
      ['Fund Groups', 'Fund Collections'],
    ])
  })

  it('shows only the selected module for a selected-module user', () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.selectedModule)
    expect(labels(filterMenuItems(menu(), '/events'))).toEqual([['Events', undefined]])
  })

  it('shows a parent only for accessible children and filters sibling submodules', () => {
    usePermissionStore().setPermissions(frontendAccessControlFixtures.restrictedSubmodule)
    expect(labels(filterMenuItems(menu(), '/admin/finance/fund-groups'))).toEqual([
      ['Finance', ['Fund Groups']],
    ])
  })

  it('shows a granted Fund Group when login permissions contain its module ID only', () => {
    usePermissionStore().setPermissions([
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

    expect(labels(filterMenuItems(menu(), '/admin/finance/fund-groups'))).toEqual([
      ['Finance', ['Fund Groups']],
    ])
  })

  it('shows Requests and Approvals independently, each from its own module', () => {
    const topLabels = (): string[] =>
      filterMenuItems(menu(), '/dashboard').map((item) => item.label)

    usePermissionStore().setPermissions([
      { role: 'Member', moduleId: '12', module: 'Requests', permissions: ['READ', 'CREATE'] },
    ])
    expect(topLabels()).toContain('Requests')
    expect(topLabels()).not.toContain('Approvals')

    usePermissionStore().setPermissions([
      { role: 'Approver', moduleId: '5', module: 'Approvals', permissions: ['APPROVEREJECT'] },
    ])
    expect(topLabels()).toContain('Approvals')
    expect(topLabels()).not.toContain('Requests')
  })

  it('shows Finance when its root module is granted without granting its submodules', () => {
    usePermissionStore().setPermissions([
      { role: 'Treasurer', moduleId: '6', module: 'Finance', permissions: ['READ'] },
    ])

    const finance = filterMenuItems(menu(), '/dashboard').find((item) => item.label === 'Finance')
    expect(finance).toBeDefined()
    expect(finance?.items).toBeUndefined()
    expect(finance?.to).toBe('/admin/finance')
  })

  it('removes a submenu and its now-empty parent after permissions are refreshed', () => {
    const store = usePermissionStore()
    store.setPermissions(frontendAccessControlFixtures.restrictedSubmodule)
    expect(labels(filterMenuItems(menu(), '/admin/finance/fund-groups'))).toEqual([
      ['Finance', ['Fund Groups']],
    ])

    store.setPermissions(frontendAccessControlFixtures.noPermission)
    expect(filterMenuItems(menu(), '/admin/finance/fund-groups')).toEqual([])
  })
})
