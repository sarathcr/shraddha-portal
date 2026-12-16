import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { ModuleApiData, ModuleTreeNode } from '@/core/permissions/types/module.types'
import { collectDescendantIds, flattenModuleTree, useModules } from './useModules'

const hoisted = vi.hoisted(() => ({
  toastAdd: vi.fn(),
  clearModuleCache: vi.fn(),
  service: {
    fetchModules: vi.fn(),
    fetchModuleTree: vi.fn(),
    createModule: vi.fn(),
    updateModule: vi.fn(),
    toggleModuleStatus: vi.fn(),
    deleteModule: vi.fn(),
  },
}))

vi.mock('@/shared/composables/useAppToast', () => ({
  useAppToast: () => ({ add: hoisted.toastAdd }),
}))

vi.mock('@/modules/auth/services/module.service', () => ({
  clearModuleCache: hoisted.clearModuleCache,
}))

vi.mock('../services/moduleManagementService', () => ({
  extractModuleApiError: (_err: unknown, fallback: string) => fallback,
  moduleManagementService: hoisted.service,
}))

const sampleTree: ModuleTreeNode[] = [
  {
    id: '6',
    module: 'Finance',
    parentModuleId: null,
    parentModuleName: null,
    isActive: true,
    subModules: [
      {
        id: '1003',
        module: 'FundCollection',
        parentModuleId: 6,
        parentModuleName: 'Finance',
        isActive: true,
        subModules: [
          {
            id: '1004',
            module: 'MonthlyDues',
            parentModuleId: 1003,
            parentModuleName: 'FundCollection',
            isActive: true,
            subModules: [],
          },
        ],
      },
    ],
  },
]

const sampleFlatModules: ModuleApiData[] = [
  { id: '6', module: 'Finance', parentModuleId: null, isActive: true },
  { id: '1003', module: 'FundCollection', parentModuleId: 6, isActive: true },
  { id: '1004', module: 'MonthlyDues', parentModuleId: 1003, isActive: true },
]

describe('useModules & tree helpers', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('flattens module tree with accurate depths and descendant counts', () => {
    const flattened = flattenModuleTree(sampleTree)
    expect(flattened).toHaveLength(3)
    expect(flattened[0]).toMatchObject({ depth: 0, descendantCount: 2, hasInactiveAncestor: false })
    expect(flattened[1]).toMatchObject({ depth: 1, descendantCount: 1, hasInactiveAncestor: false })
    expect(flattened[2]).toMatchObject({ depth: 2, descendantCount: 0, hasInactiveAncestor: false })
  })

  it('flags last children and ancestor guide lines for tree connectors', () => {
    const leaf = (id: string, subModules: ModuleTreeNode[] = []): ModuleTreeNode => ({
      id,
      module: id,
      parentModuleId: null,
      isActive: true,
      subModules,
    })
    // Access (├) → Audit (└, guide under Access) ; Modules (└) → Logs (└, no guide)
    const rows = flattenModuleTree(
      [leaf('Access', [leaf('Audit')]), leaf('Modules', [leaf('Logs')])],
      1,
    )
    expect(rows.map((r) => [r.node.id, r.isLastChild, r.ancestorHasNextSibling])).toEqual([
      ['Access', false, []],
      ['Audit', true, [true]],
      ['Modules', true, []],
      ['Logs', true, [false]],
    ])
  })

  it('flattens module tree respecting collapsed parent IDs', () => {
    const collapsed = new Set(['6'])
    const flattened = flattenModuleTree(sampleTree, 0, false, collapsed)
    expect(flattened).toHaveLength(1)
    expect(flattened[0]?.node.id).toBe('6')
  })

  it('collects all descendant IDs accurately', () => {
    const ids = collectDescendantIds(sampleTree[0]!)
    expect(ids.has('1003')).toBe(true)
    expect(ids.has('1004')).toBe(true)
    expect(ids.has('6')).toBe(false)
  })

  it('loads modules with includeInactive passed to service', async () => {
    hoisted.service.fetchModules.mockResolvedValue([])
    const { loadModules } = useModules()
    await loadModules(false)
    expect(hoisted.service.fetchModules).toHaveBeenCalledWith(false)
    await loadModules(true)
    expect(hoisted.service.fetchModules).toHaveBeenCalledWith(true)
  })

  it('creates a sub-module without synthesizing session access, clears cache, and reloads tree', async () => {
    const store = usePermissionStore()
    store.setPermissions([
      { role: 'AdminHR', module: 'Finance', permissions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    ])
    const setAvailableModulesSpy = vi.spyOn(store, 'setAvailableModules')

    hoisted.service.createModule.mockResolvedValue({
      data: { id: '1005', module: 'Expenses', parentModuleId: 6, isActive: true },
      message: 'Module created successfully',
    })
    hoisted.service.fetchModules.mockResolvedValue(sampleFlatModules)

    const { createModule, moduleTree } = useModules()
    const ok = await createModule({
      module: 'Expenses',
      parentModuleId: 6,
      isActive: true,
      rolePermissions: [{ roleId: 2, permissions: ['READ'] }],
    })

    expect(ok).toBe(true)
    expect(hoisted.clearModuleCache).toHaveBeenCalledOnce()
    expect(setAvailableModulesSpy).toHaveBeenCalledWith(sampleFlatModules)
    expect(store.userPermissions.some((p) => p.module === 'Expenses')).toBe(false)
    expect(moduleTree.value).toHaveLength(1)
  })

  it('moves a module under another parent and announces with toast', async () => {
    hoisted.service.updateModule.mockResolvedValue({
      data: { id: '1003', module: 'FundCollection', parentModuleId: 8, isActive: true },
      message: 'Updated',
    })
    hoisted.service.fetchModules.mockResolvedValue([])

    const { moveModule } = useModules()
    const target = sampleTree[0]!.subModules[0]!
    const ok = await moveModule(target, 8, 'Events')

    expect(ok).toBe(true)
    expect(hoisted.service.updateModule).toHaveBeenCalledWith('1003', {
      module: 'FundCollection',
      parentModuleId: 8,
      isActive: true,
      rolePermissions: null,
    })
    expect(hoisted.toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        detail: "Moved 'FundCollection' under 'Events'.",
      }),
    )
  })

  it('converts a sub-module to a top-level module when targetParentId is null', async () => {
    hoisted.service.updateModule.mockResolvedValue({
      data: { id: '1003', module: 'FundCollection', parentModuleId: null, isActive: true },
      message: 'Updated',
    })
    hoisted.service.fetchModules.mockResolvedValue([])

    const { moveModule } = useModules()
    const target = sampleTree[0]!.subModules[0]!
    const ok = await moveModule(target, null)

    expect(ok).toBe(true)
    expect(hoisted.service.updateModule).toHaveBeenCalledWith('1003', {
      module: 'FundCollection',
      parentModuleId: null,
      isActive: true,
      rolePermissions: null,
    })
    expect(hoisted.toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        detail: "Converted 'FundCollection' to a top-level module.",
      }),
    )
  })

  it('deletes a parent module cleanly and strips removed subtree from session permissions', async () => {
    const store = usePermissionStore()
    store.setPermissions([
      { role: 'AdminHR', module: 'Finance', permissions: ['READ'] },
      { role: 'AdminHR', module: 'FundCollection', permissions: ['READ'] },
      { role: 'AdminHR', module: 'MonthlyDues', permissions: ['READ'] },
      { role: 'AdminHR', module: 'Settings', permissions: ['READ'] },
    ])
    hoisted.service.deleteModule.mockResolvedValue({
      message: 'Deleted',
      deletedModuleCount: 3,
      removedPermissionCount: 6,
    })
    hoisted.service.fetchModules.mockResolvedValue([])

    const { deleteModule } = useModules()
    const ok = await deleteModule(sampleTree[0]!)

    expect(ok).toBe(true)
    expect(store.userPermissions.map((p) => p.module)).toEqual([
      'Finance',
      'FundCollection',
      'MonthlyDues',
      'Settings',
    ])
    expect(hoisted.clearModuleCache).toHaveBeenCalledOnce()
  })
})
