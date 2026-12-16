<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, onMounted, ref } from 'vue'
import {
  AppButton,
  AppDialog,
  AppToast,
  ConfirmDialog,
  DialogFooter,
  HistoryDrawer,
  NoData,
  PageLayout,
  RoleAccordionSkeleton,
  TableSearch,
} from '@/shared/components'
import { useHistory } from '@/shared/composables/useHistory'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import type { ModuleTreeNode } from '@/core/permissions/types/module.types'
import ModuleForm from '../components/ModuleForm.vue'
import ModuleAccordionItem from '../components/ModuleAccordionItem.vue'
import { useModuleAccordion } from '../composables/useModuleAccordion'
import { useModuleDialogs } from '../composables/useModuleDialogs'
import { useModules } from '../composables/useModules'
import { filterModuleTree, findModuleById } from '../utils/moduleTreeHelpers'

const { canCreate, canUpdate, canDelete } = useModulePermissions(MODULE_IDS.Settings)
const {
  moduleTree,
  isLoading,
  isSaving,
  isDeleting,
  loadModules,
  createModule,
  updateModule,
  toggleModuleStatus,
  deleteModule,
} = useModules()

// `searchInput` follows the box; `searchQuery` is the debounced term TableSearch applies.
const searchInput = ref('')
const searchQuery = ref('')

const {
  dialogVisible,
  editableModule,
  presetParentId,
  moduleFormRef,
  deleteDialogVisible,
  dialogHeader,
  deleteConfirmMessage,
  openAddModuleDialog,
  openAddSubModuleDialog,
  openEditModuleDialog,
  closeDialog,
  handleFormSubmit,
  confirmDelete,
  handleDeleteConfirm,
} = useModuleDialogs({
  moduleTree,
  isDeleting,
  createModule,
  updateModule,
  deleteModule,
})

const { isSearchActive, isExpanded, toggleExpand } = useModuleAccordion(searchQuery)

const visibleRoots = computed(() => filterModuleTree(moduleTree.value, searchQuery.value))

// Search renders pruned copies of nodes; hand the handlers the full node so subtree-based
// logic (cascade counts, session permission updates) sees every descendant.
const fullNode = (node: ModuleTreeNode): ModuleTreeNode =>
  findModuleById(moduleTree.value, node.id) ?? node

const {
  historyDrawerVisible,
  historyData,
  loading: historyLoading,
  error: historyError,
  historySubject,
  loadHistory,
} = useHistory()

const showHistoryDrawer = async (node: ModuleTreeNode): Promise<void> =>
  loadHistory('module', node.id, {
    kind: 'module',
    name: node.module,
    description: node.parentModuleName
      ? `Sub-module under ${node.parentModuleName}`
      : 'Root module',
    status: node.isActive,
  })

onMounted(() => {
  void loadModules(true)
})
</script>

<template>
  <PageLayout title="Module Management">
    <AppToast />

    <AppDialog
      v-model:visible="dialogVisible"
      :header="dialogHeader"
      :draggable="false"
      :style="{ width: 'min(48rem, calc(100vw - 2rem))' }"
      :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
      modal
      class="mx-4"
      @hide="closeDialog"
    >
      <div v-if="dialogVisible" class="max-h-[min(70vh,40rem)] overflow-y-auto">
        <ModuleForm
          ref="moduleFormRef"
          :initial-data="editableModule"
          :preset-parent-id="presetParentId"
          :module-tree="moduleTree"
          :is-saving="isSaving"
          @submit="handleFormSubmit"
          @cancel="closeDialog"
        />
      </div>
      <template #footer>
        <DialogFooter
          :save-loading="isSaving"
          :save-disabled="isSaving"
          @cancel="closeDialog"
          @submit="moduleFormRef?.onSubmit && moduleFormRef.onSubmit()"
        />
      </template>
    </AppDialog>

    <ConfirmDialog
      v-model:visible="deleteDialogVisible"
      title="Delete Module"
      :message="deleteConfirmMessage"
      confirm-label="Delete"
      :loading="isDeleting"
      @confirm="handleDeleteConfirm"
    />

    <section
      class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <header
        class="flex min-h-[72px] flex-wrap items-center justify-between gap-shr-md border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
      >
        <TableSearch
          v-model="searchInput"
          input-id="module-search"
          placeholder="Search modules or sub-modules"
          @search="searchQuery = $event"
        />
        <AppButton
          v-if="canCreate"
          label="Add Module"
          icon="pi pi-plus"
          @click="openAddModuleDialog"
        />
      </header>

      <RoleAccordionSkeleton v-if="isLoading" :count="5" />

      <div
        v-else-if="visibleRoots.length"
        class="divide-y divide-neutral-divider"
        aria-label="Modules"
      >
        <ModuleAccordionItem
          v-for="root in visibleRoots"
          :key="root.id"
          :node="root"
          :is-expanded="isExpanded(root.id)"
          :can-create="canCreate"
          :can-update="canUpdate"
          :can-delete="canDelete"
          @toggle-expand="toggleExpand(root.id)"
          @toggle-status="(node, value) => toggleModuleStatus(fullNode(node), value)"
          @add-submodule="(node) => openAddSubModuleDialog(fullNode(node))"
          @edit="(node) => openEditModuleDialog(fullNode(node))"
          @history="(node) => showHistoryDrawer(fullNode(node))"
          @delete="(node) => confirmDelete(fullNode(node))"
        />
      </div>

      <NoData v-else-if="isSearchActive" variant="no-results" title="No matching modules" />

      <NoData v-else icon="pi pi-th-large" title="No modules found" />
    </section>

    <HistoryDrawer
      v-model:visible="historyDrawerVisible"
      :history-data="historyData"
      :loading="historyLoading"
      :error="historyError"
      :subject="historySubject"
      title="Module History"
    />
  </PageLayout>
</template>
