import { computed, ref, type Ref } from 'vue'
import type { ModuleTreeNode, SaveModulePayload } from '@/core/permissions/types/module.types'
import { flattenModuleTree } from './useModules'
import type ModuleForm from '../components/ModuleForm.vue'

interface UseModuleDialogsOptions {
  moduleTree: Ref<ModuleTreeNode[]>
  isDeleting: Ref<boolean>
  createModule: (payload: SaveModulePayload) => Promise<boolean>
  updateModule: (moduleId: string, payload: SaveModulePayload) => Promise<boolean>
  deleteModule: (node: ModuleTreeNode) => Promise<boolean>
}

export function useModuleDialogs({
  moduleTree,
  isDeleting,
  createModule,
  updateModule,
  deleteModule,
}: UseModuleDialogsOptions) {
  const dialogVisible = ref(false)
  const editableModule = ref<ModuleTreeNode | null>(null)
  const presetParentId = ref<number | null>(null)
  const moduleFormRef = ref<InstanceType<typeof ModuleForm> | null>(null)

  const deleteDialogVisible = ref(false)
  const moduleToDelete = ref<ModuleTreeNode | null>(null)

  const dialogHeader = computed(() => {
    if (editableModule.value) {
      return `Edit Module: ${editableModule.value.module}`
    }
    if (presetParentId.value != null) {
      const parent = flattenModuleTree(moduleTree.value).find(
        (r) => Number(r.node.id) === presetParentId.value,
      )
      return parent ? `Add Sub-module under ${parent.node.module}` : 'Add Sub-module'
    }
    return 'Add Module'
  })

  const deleteConfirmMessage = computed(() => {
    if (!moduleToDelete.value) {
      return 'Are you sure you want to delete this module?'
    }
    const match = flattenModuleTree(moduleTree.value).find(
      (item) => item.node.id === moduleToDelete.value?.id,
    )
    const descendants = match?.descendantCount ?? 0
    if (descendants > 0) {
      return `Deleting "${moduleToDelete.value.module}" will also remove ${descendants} nested sub-module(s) and all linked role permissions. This cannot be undone.`
    }
    return `Deleting "${moduleToDelete.value.module}" will remove all linked role permissions for this module. This cannot be undone.`
  })

  const openAddModuleDialog = (): void => {
    editableModule.value = null
    presetParentId.value = null
    dialogVisible.value = true
  }

  const openAddSubModuleDialog = (parent: ModuleTreeNode): void => {
    editableModule.value = null
    presetParentId.value = Number(parent.id)
    dialogVisible.value = true
  }

  const openEditModuleDialog = (node: ModuleTreeNode): void => {
    editableModule.value = node
    presetParentId.value = null
    dialogVisible.value = true
  }

  const closeDialog = (): void => {
    dialogVisible.value = false
    editableModule.value = null
    presetParentId.value = null
  }

  const handleFormSubmit = async (payload: SaveModulePayload): Promise<void> => {
    const success = editableModule.value
      ? await updateModule(editableModule.value.id, payload)
      : await createModule(payload)
    if (success) {
      closeDialog()
    }
  }

  const confirmDelete = (node: ModuleTreeNode): void => {
    moduleToDelete.value = node
    deleteDialogVisible.value = true
  }

  const handleDeleteConfirm = async (): Promise<void> => {
    if (!moduleToDelete.value || isDeleting.value) return
    const success = await deleteModule(moduleToDelete.value)
    if (success) {
      deleteDialogVisible.value = false
      moduleToDelete.value = null
    }
  }

  return {
    dialogVisible,
    editableModule,
    presetParentId,
    moduleFormRef,
    deleteDialogVisible,
    moduleToDelete,
    dialogHeader,
    deleteConfirmMessage,
    openAddModuleDialog,
    openAddSubModuleDialog,
    openEditModuleDialog,
    closeDialog,
    handleFormSubmit,
    confirmDelete,
    handleDeleteConfirm,
  }
}
