<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { onMounted, ref, watch } from 'vue'
import {
  AppButton,
  AppDialog,
  ConfirmDialog,
  DialogFooter,
  HistoryDrawer,
  NoData,
  RoleAccordionSkeleton,
} from '@/shared/components'
import RoleForm from './RoleForm.vue'
import RoleAccordionItem from './RoleAccordionItem.vue'
import { useRoles } from '@/modules/roles/composables/useRole'
import type { Role } from '@/modules/roles/types/role.types'
import { useHistory } from '@/shared/composables/useHistory'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { useRolePermissionsDraft } from '../composables/useRolePermissionsDraft'
import { useRoleInactivationConfirm } from '../composables/useRoleInactivationConfirm'

const {
  canCreate,
  canUpdate,
  canDelete,
  canRead: canViewHistory,
} = useModulePermissions(MODULE_IDS.RolesAndAccess)

const {
  roles,
  isLoading,
  createRole,
  editRole,
  deleteRole,
  onStatusToggle,
  totalRecords,
  pageNumber,
  pageSize,
  onLazyLoad,
} = useRoles()

const roleFormDialogVisible = ref(false)
const roleFormRef = ref<InstanceType<typeof RoleForm> | null>(null)
const isSavingRole = ref(false)
const editableRole = ref<Role | null>(null)
const deleteDialogVisible = ref(false)
const isDeletingRole = ref(false)
const roleToDelete = ref<Role | null>(null)
const dialogHeader = ref('Create Role')
const expandedRoleIds = ref<string[]>([])
const permissionStore = usePermissionStore()
const {
  historyDrawerVisible,
  historyData,
  loading: historyLoading,
  error: historyError,
  historySubject,
  loadHistory,
} = useHistory()

const {
  savingPermissionsRoleId,
  getRolePermissionModules,
  permissionsChanged,
  setRoleModulePermissions,
  initializePermissionDraft,
  saveRolePermissions,
} = useRolePermissionsDraft(editRole, canUpdate)

const {
  inactivationDialogVisible,
  inactivationMessage,
  isInactivating,
  requestStatusChange,
  confirmInactivation,
  cancelInactivation,
} = useRoleInactivationConfirm(onStatusToggle)

const loadRolePage = (page: number): void => {
  void onLazyLoad({
    first: (page - 1) * pageSize.value,
    rows: pageSize.value,
    filters: undefined,
    sortField: null,
    sortOrder: null,
  })
}

const toggleRoleExpanded = async (id: string): Promise<void> => {
  if (expandedRoleIds.value.includes(id)) {
    expandedRoleIds.value = expandedRoleIds.value.filter((current) => current !== id)
    return
  }
  await permissionStore.fetchAvailableModules(true)
  const role = roles.value.find((item) => item.id === id)
  if (role) initializePermissionDraft(role)
  expandedRoleIds.value = [...expandedRoleIds.value, id]
}

const onAddNewRole = (): void => {
  dialogHeader.value = 'Create Role'
  editableRole.value = null
  roleFormDialogVisible.value = true
}

const handleRoleFormSubmit = async (payload: Role): Promise<void> => {
  if (isSavingRole.value) return
  isSavingRole.value = true
  try {
    const success = payload.id ? await editRole(payload) : await createRole(payload)
    if (success) roleFormDialogVisible.value = false
  } finally {
    isSavingRole.value = false
  }
}

const handleRoleFormCancel = (): void => {
  roleFormDialogVisible.value = false
  editableRole.value = null
}

const onEditRole = (role: Role): void => {
  dialogHeader.value = `Edit Role: ${role.roleName}`
  editableRole.value = JSON.parse(JSON.stringify(role)) as Role
  roleFormDialogVisible.value = true
}

const onDeleteRole = async (): Promise<void> => {
  if (!roleToDelete.value || isDeletingRole.value) return
  isDeletingRole.value = true
  try {
    if (await deleteRole(roleToDelete.value)) {
      deleteDialogVisible.value = false
      roleToDelete.value = null
    }
  } finally {
    isDeletingRole.value = false
  }
}

const showHistoryDrawer = async (role: Role): Promise<void> =>
  loadHistory('role', role.id, {
    kind: 'role',
    name: role.roleName,
    description: role.description?.trim() || 'No description',
    status: role.isActive,
  })

const onDeletePrompt = (role: Role): void => {
  roleToDelete.value = role
  deleteDialogVisible.value = true
}

onMounted(() => loadRolePage(1))
onMounted(() => {
  void permissionStore.fetchAvailableModules()
})

watch([roleFormDialogVisible, deleteDialogVisible], ([formVisible, deleteVisible]) => {
  document.body.classList.toggle('no-scroll', formVisible || deleteVisible)
})

defineExpose({ onAddNewRole })
</script>

<template>
  <div class="h-full min-w-0 space-y-4">
    <AppDialog
      :draggable="false"
      v-model:visible="roleFormDialogVisible"
      :header="dialogHeader"
      :style="{ width: 'min(50rem, calc(100vw - 2rem))' }"
      :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
      modal
      class="mx-4"
      @hide="handleRoleFormCancel"
    >
      <div
        v-if="roleFormDialogVisible"
        class="relative flex max-h-[min(70vh,40rem)] flex-col overflow-y-auto"
      >
        <RoleForm
          ref="roleFormRef"
          class="flex-1 overflow-y-auto"
          :initialData="editableRole"
          :isSaving="isSavingRole"
          @submit="handleRoleFormSubmit"
          @cancel="handleRoleFormCancel"
        />
      </div>
      <template #footer>
        <DialogFooter
          @cancel="handleRoleFormCancel"
          @submit="roleFormRef?.onSubmit && roleFormRef.onSubmit()"
          :saveLoading="isSavingRole"
          :saveDisabled="isSavingRole"
        />
      </template>
    </AppDialog>

    <ConfirmDialog
      v-model:visible="deleteDialogVisible"
      message="Are you sure you want to delete this role?"
      :loading="isDeletingRole"
      @confirm="onDeleteRole"
    />

    <ConfirmDialog
      v-model:visible="inactivationDialogVisible"
      title="Inactivate Role"
      :message="inactivationMessage"
      confirm-label="Save"
      confirm-variant="danger"
      :loading="isInactivating"
      @confirm="confirmInactivation"
      @cancel="cancelInactivation"
    />

    <section class="overflow-hidden border border-neutral-divider bg-neutral-surface">
      <header
        class="flex min-h-[72px] items-center justify-end border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
      >
        <AppButton v-if="canCreate" label="Create Role" icon="pi pi-plus" @click="onAddNewRole" />
      </header>

      <RoleAccordionSkeleton v-if="isLoading" :count="Math.min(pageSize, 5)" />

      <div v-else-if="roles.length" class="divide-y divide-neutral-divider" aria-label="Roles">
        <RoleAccordionItem
          v-for="role in roles"
          :key="role.id"
          :role="role"
          :is-expanded="expandedRoleIds.includes(role.id)"
          :can-update="canUpdate"
          :can-delete="canDelete"
          :can-view-history="canViewHistory"
          :is-saving-permissions="savingPermissionsRoleId === role.id"
          :permissions-changed="permissionsChanged(role)"
          :permission-modules="getRolePermissionModules(role)"
          @toggle-expand="toggleRoleExpanded(role.id)"
          @status-toggle="requestStatusChange(role, $event)"
          @edit="onEditRole(role)"
          @delete="onDeletePrompt(role)"
          @view-history="showHistoryDrawer(role)"
          @save-permissions="saveRolePermissions(role)"
          @update-permissions="
            setRoleModulePermissions(role.id, $event.moduleId, $event.permissions)
          "
        />
      </div>
      <NoData v-else icon="pi pi-shield" title="No roles found" />
      <footer
        v-if="totalRecords > pageSize"
        class="flex items-center justify-between gap-3 border-t border-neutral-divider px-shr-lg py-shr-md sm:px-shr-2xl"
        aria-label="Role list pagination"
      >
        <span class="font-poppins text-role-caption text-neutral-text-muted">
          Page {{ pageNumber }} of {{ Math.ceil(totalRecords / pageSize) }}
        </span>
        <div class="flex gap-2">
          <AppButton
            label="Previous"
            size="small"
            variant="secondary"
            :disabled="pageNumber <= 1 || isLoading"
            @click="loadRolePage(pageNumber - 1)"
          />
          <AppButton
            label="Next"
            size="small"
            variant="secondary"
            :disabled="pageNumber >= Math.ceil(totalRecords / pageSize) || isLoading"
            @click="loadRolePage(pageNumber + 1)"
          />
        </div>
      </footer>
    </section>
    <HistoryDrawer
      v-model:visible="historyDrawerVisible"
      :historyData="historyData"
      :loading="historyLoading"
      :error="historyError"
      title="Role History"
      :subject="historySubject"
    />
  </div>
</template>
