import type { ModuleApiData, ModuleTreeNode } from '@/core/permissions/types/module.types'

/**
 * Builds a hierarchical tree from a flat list of modules based on parentModuleId.
 * Preserves order while nesting children inside parent's subModules array.
 */
export function buildModuleTree(modules: ModuleApiData[]): ModuleTreeNode[] {
  const map = new Map<string, ModuleTreeNode>()
  const roots: ModuleTreeNode[] = []

  for (const item of modules) {
    map.set(String(item.id), {
      ...item,
      subModules: [],
    })
  }

  for (const item of modules) {
    const node = map.get(String(item.id))!
    if (item.parentModuleId != null && map.has(String(item.parentModuleId))) {
      map.get(String(item.parentModuleId))!.subModules.push(node)
    } else {
      roots.push(node)
    }
  }

  return roots
}

/**
 * Returns a pruned copy of the tree for a search query. A node is kept when its name
 * matches (case-insensitive) or any descendant matches, so ancestors of a match stay
 * visible. A matching node keeps its whole subtree, so it never looks empty when it is
 * not. An empty query returns the tree unchanged.
 */
export function filterModuleTree(tree: ModuleTreeNode[], query: string): ModuleTreeNode[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return tree

  const prune = (nodes: ModuleTreeNode[]): ModuleTreeNode[] => {
    const kept: ModuleTreeNode[] = []
    for (const node of nodes) {
      if (node.module.toLowerCase().includes(needle)) {
        kept.push(node)
        continue
      }
      const children = prune(node.subModules ?? [])
      if (children.length) kept.push({ ...node, subModules: children })
    }
    return kept
  }
  return prune(tree)
}

/** Finds a node anywhere in the tree by id. */
export function findModuleById(tree: ModuleTreeNode[], id: string): ModuleTreeNode | undefined {
  for (const node of tree) {
    if (String(node.id) === String(id)) return node
    const found = findModuleById(node.subModules ?? [], id)
    if (found) return found
  }
  return undefined
}

/**
 * Guide columns drawn before a sub-module's connector. Past `maxColumns` ancestor levels the
 * leading columns merge into one (drawn when any merged ancestor continues), so the indent stops
 * growing after level 3 while every continuing parent line stays visible.
 */
export function visibleGuideColumns(ancestorHasNextSibling: boolean[], maxColumns = 2): boolean[] {
  if (ancestorHasNextSibling.length <= maxColumns) return ancestorHasNextSibling
  const keep = maxColumns - 1
  const merged = ancestorHasNextSibling.slice(0, ancestorHasNextSibling.length - keep)
  return [merged.some(Boolean), ...ancestorHasNextSibling.slice(-keep)]
}
