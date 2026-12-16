import { ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { clearModuleCache } from '@/modules/auth/services/module.service'
import type { ModuleTreeNode, SaveModulePayload } from '@/core/permissions/types/module.types'
import { extractModuleApiError, moduleManagementService } from '../services/moduleManagementService'
import { buildModuleTree } from '../utils/moduleTreeHelpers'

export interface FlattenedModuleNode {
  node: ModuleTreeNode
  depth: number
  descendantCount: number
  hasInactiveAncestor: boolean
  /** True when this node is the last of its siblings (draws a └ connector instead of ├) */
  isLastChild: boolean
  /** One flag per ancestor level below the list root: true when that ancestor has a later sibling */
  ancestorHasNextSibling: boolean[]
}

export function countDescendants(node: ModuleTreeNode): number {
  let count = 0
  for (const child of node.subModules ?? []) {
    count += 1 + countDescendants(child)
  }
  return count
}

export function collectDescendantIds(node: ModuleTreeNode): Set<string> {
  const ids = new Set<string>()
  const visit = (item: ModuleTreeNode): void => {
    for (const child of item.subModules ?? []) {
      ids.add(String(child.id))
      visit(child)
    }
  }
  visit(node)
  return ids
}

export function flattenModuleTree(
  nodes: ModuleTreeNode[],
  depth = 0,
  hasInactiveAncestor = false,
  collapsedIds?: Set<string>,
  ancestorHasNextSibling: boolean[] = [],
): FlattenedModuleNode[] {
  const result: FlattenedModuleNode[] = []
  nodes.forEach((node, index) => {
    const isLastChild = index === nodes.length - 1
    result.push({
      node,
      depth,
      descendantCount: countDescendants(node),
      hasInactiveAncestor,
      isLastChild,
      ancestorHasNextSibling,
    })
    const isCollapsed = collapsedIds?.has(String(node.id)) ?? false
    if (node.subModules?.length && !isCollapsed) {
      result.push(
        ...flattenModuleTree(
          node.subModules,
          depth + 1,
          hasInactiveAncestor || node.isActive === false,
          collapsedIds,
          [...ancestorHasNextSibling, !isLastChild],
        ),
      )
    }
  })
  return result
}

export function useModules(): {
  moduleTree: Ref<ModuleTreeNode[]>
  isLoading: Ref<boolean>
  isSaving: Ref<boolean>
  isDeleting: Ref<boolean>
  loadModules: (includeInactive?: boolean) => Promise<void>
  createModule: (payload: SaveModulePayload) => Promise<boolean>
  updateModule: (moduleId: string, payload: SaveModulePayload) => Promise<boolean>
  moveModule: (
    node: ModuleTreeNode,
    targetParentId: number | null,
    targetParentName?: string,
  ) => Promise<boolean>
  toggleModuleStatus: (node: ModuleTreeNode, targetStatus: boolean) => Promise<boolean>
  deleteModule: (node: ModuleTreeNode) => Promise<boolean>
} {
  const toast = useAppToast()
  const permissionStore = usePermissionStore()

  const moduleTree = ref<ModuleTreeNode[]>([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const isDeleting = ref(false)
  const currentIncludeInactive = ref(true)

  const loadModules = async (includeInactive?: boolean): Promise<void> => {
    if (typeof includeInactive === 'boolean') {
      currentIncludeInactive.value = includeInactive
    }
    isLoading.value = true
    try {
      const rawModules = await moduleManagementService.fetchModules(currentIncludeInactive.value)
      moduleTree.value = buildModuleTree(rawModules)
      permissionStore.setAvailableModules(rawModules)
      clearModuleCache()
    } catch (error) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: extractModuleApiError(error, 'Failed to load modules.'),
        life: 3000,
      })
    } finally {
      isLoading.value = false
    }
  }

  const createModule = async (payload: SaveModulePayload): Promise<boolean> => {
    isSaving.value = true
    try {
      const { message } = await moduleManagementService.createModule(payload)
      await loadModules()
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: message,
        life: 3000,
      })
      return true
    } catch (error) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: extractModuleApiError(error, 'Failed to create module.'),
        life: 4000,
      })
      return false
    } finally {
      isSaving.value = false
    }
  }

  const updateModule = async (moduleId: string, payload: SaveModulePayload): Promise<boolean> => {
    isSaving.value = true
    try {
      const { message } = await moduleManagementService.updateModule(moduleId, payload)
      await loadModules()
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: message,
        life: 3000,
      })
      return true
    } catch (error) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: extractModuleApiError(error, 'Failed to update module.'),
        life: 4000,
      })
      return false
    } finally {
      isSaving.value = false
    }
  }

  const moveModule = async (
    node: ModuleTreeNode,
    targetParentId: number | null,
    targetParentName?: string,
  ): Promise<boolean> => {
    isSaving.value = true
    try {
      const payload: SaveModulePayload = {
        module: node.module,
        parentModuleId: targetParentId,
        isActive: node.isActive !== false,
        rolePermissions: null,
      }
      await moduleManagementService.updateModule(node.id, payload)
      await loadModules()
      const detail = targetParentName
        ? `Moved '${node.module}' under '${targetParentName}'.`
        : `Converted '${node.module}' to a top-level module.`
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail,
        life: 3000,
      })
      return true
    } catch (error) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: extractModuleApiError(error, `Failed to move '${node.module}'.`),
        life: 4000,
      })
      return false
    } finally {
      isSaving.value = false
    }
  }

  const toggleModuleStatus = async (
    node: ModuleTreeNode,
    targetStatus: boolean,
  ): Promise<boolean> => {
    try {
      const { message } = await moduleManagementService.toggleModuleStatus(node.id, targetStatus)
      await loadModules()
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: message,
        life: 3000,
      })
      return true
    } catch (error) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: extractModuleApiError(error, 'Failed to update module status.'),
        life: 4000,
      })
      return false
    }
  }

  const deleteModule = async (node: ModuleTreeNode): Promise<boolean> => {
    isDeleting.value = true
    try {
      const result = await moduleManagementService.deleteModule(node.id)
      await loadModules()
      toast.add({
        severity: 'success',
        summary: 'Deleted',
        detail: result.message,
        life: 3500,
      })
      return true
    } catch (error) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: extractModuleApiError(error, 'Failed to delete module.'),
        life: 4000,
      })
      return false
    } finally {
      isDeleting.value = false
    }
  }

  return {
    moduleTree,
    isLoading,
    isSaving,
    isDeleting,
    loadModules,
    createModule,
    updateModule,
    moveModule,
    toggleModuleStatus,
    deleteModule,
  }
}
