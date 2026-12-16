import { describe, expect, it } from 'vitest'
import {
  buildModuleTree,
  filterModuleTree,
  findModuleById,
  visibleGuideColumns,
} from './moduleTreeHelpers'
import type { ModuleApiData } from '@/core/permissions/types/module.types'

describe('moduleTreeHelpers', () => {
  it('returns empty array when given empty list', () => {
    expect(buildModuleTree([])).toEqual([])
  })

  it('correctly nests sub-modules under their parent module', () => {
    const flat: ModuleApiData[] = [
      { id: '1', module: 'Finance', parentModuleId: null, isActive: true },
      { id: '2', module: 'FundCollection', parentModuleId: 1, isActive: true },
      { id: '3', module: 'Expenses', parentModuleId: 1, isActive: false },
      { id: '4', module: 'Settings', parentModuleId: null, isActive: true },
    ]

    const tree = buildModuleTree(flat)

    expect(tree).toHaveLength(2)
    expect(tree[0].module).toBe('Finance')
    expect(tree[0].subModules).toHaveLength(2)
    expect(tree[0].subModules[0].module).toBe('FundCollection')
    expect(tree[0].subModules[1].module).toBe('Expenses')

    expect(tree[1].module).toBe('Settings')
    expect(tree[1].subModules).toHaveLength(0)
  })

  it('handles multi-level hierarchy (root -> child -> grandchild)', () => {
    const flat: ModuleApiData[] = [
      { id: '1', module: 'Finance', parentModuleId: null, isActive: true },
      { id: '2', module: 'Expenses', parentModuleId: 1, isActive: true },
      { id: '3', module: 'PettyCash', parentModuleId: 2, isActive: true },
    ]

    const tree = buildModuleTree(flat)

    expect(tree).toHaveLength(1)
    expect(tree[0].subModules).toHaveLength(1)
    expect(tree[0].subModules[0].subModules).toHaveLength(1)
    expect(tree[0].subModules[0].subModules[0].module).toBe('PettyCash')
  })

  it('treats orphan nodes without existing parent in the list as root nodes', () => {
    const flat: ModuleApiData[] = [
      { id: '2', module: 'FundCollection', parentModuleId: 99, isActive: true },
    ]

    const tree = buildModuleTree(flat)

    expect(tree).toHaveLength(1)
    expect(tree[0].module).toBe('FundCollection')
  })
})

describe('filterModuleTree', () => {
  const tree = buildModuleTree([
    { id: '1', module: 'Settings', parentModuleId: null, isActive: true },
    { id: '2', module: 'Access', parentModuleId: 1, isActive: true },
    { id: '3', module: 'Audit', parentModuleId: 2, isActive: true },
    { id: '4', module: 'Modules', parentModuleId: 1, isActive: true },
    { id: '5', module: 'Dashboard', parentModuleId: null, isActive: true },
  ])

  const names = (nodes: ReturnType<typeof filterModuleTree>): unknown[] =>
    nodes.map((n) => [n.module, names(n.subModules)])

  it('keeps the ancestors of a nested match and drops unrelated branches', () => {
    expect(names(filterModuleTree(tree, 'AUD'))).toEqual([
      ['Settings', [['Access', [['Audit', []]]]]],
    ])
  })

  it('keeps a matching root with its whole subtree and hides other roots', () => {
    expect(names(filterModuleTree(tree, 'dash'))).toEqual([['Dashboard', []]])
    expect(filterModuleTree(tree, 'settings')[0]!.subModules).toHaveLength(2)
  })

  it('returns an empty list when nothing matches', () => {
    expect(filterModuleTree(tree, 'zzz')).toEqual([])
  })

  it('returns the tree unchanged for an empty or blank query', () => {
    expect(filterModuleTree(tree, '')).toBe(tree)
    expect(filterModuleTree(tree, '   ')).toBe(tree)
  })

  it('does not mutate the source tree', () => {
    filterModuleTree(tree, 'aud')
    expect(tree[0]!.subModules).toHaveLength(2)
  })
})

describe('findModuleById', () => {
  const tree = buildModuleTree([
    { id: '1', module: 'Settings', parentModuleId: null, isActive: true },
    { id: '2', module: 'Access', parentModuleId: 1, isActive: true },
    { id: '3', module: 'Audit', parentModuleId: 2, isActive: true },
  ])

  it('finds root and nested nodes', () => {
    expect(findModuleById(tree, '1')?.module).toBe('Settings')
    expect(findModuleById(tree, '3')?.module).toBe('Audit')
  })

  it('returns undefined for an unknown id', () => {
    expect(findModuleById(tree, '99')).toBeUndefined()
  })
})

describe('visibleGuideColumns', () => {
  it('keeps up to two ancestor columns as they are', () => {
    expect(visibleGuideColumns([])).toEqual([])
    expect(visibleGuideColumns([true, false])).toEqual([true, false])
  })

  it('merges leading columns past level 3 so the indent stops growing', () => {
    expect(visibleGuideColumns([false, false, true])).toEqual([false, true])
    expect(visibleGuideColumns([true, false, false])).toEqual([true, false])
    expect(visibleGuideColumns([false, true, false, true])).toEqual([true, true])
  })
})
