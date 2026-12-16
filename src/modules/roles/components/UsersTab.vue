<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { ref, computed, watch } from 'vue'
import {
  AppDialog,
  BaseTable,
  ConfirmDialog,
  DialogFooter,
  HistoryDrawer,
  RecordActionMenu,
} from '@/shared/components'
import { useAppToast } from '@/shared/composables/useAppToast'
import { useUsers } from '@/modules/roles/composables/useUser'
import UserForm from './UserForm.vue'
import UserImportDialog from './UserImportDialog.vue'
import UserTableCell, { type UserCellField } from './UserTableCell.vue'
import UsersTableEmpty from './UsersTableEmpty.vue'
import UsersTableToolbar from './UsersTableToolbar.vue'
import { useHistory } from '@/shared/composables/useHistory'
import type { User } from '@/modules/roles/types/user.types'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { useUserColumns } from '../composables/useUserColumns'
import { useBulkUserDelete } from '../composables/useBulkUserDelete'
import { executeUserFormSubmit } from '../utils/userFormSubmitHelpers'
import { toEditableUser, userRoleNames } from '../utils/userHelpers'
import { useUserEditGuards } from '../composables/useUserEditGuards'

const MODULE_ID = MODULE_IDS.RolesAndAccess

const { canCreate, canUpdate, canDelete, canRead: canViewHistory } = useModulePermissions(MODULE_ID)

const {
  users,
  roles,
  teams,
  isLoading,
  totalRecords,
  pageSize,
  fetchInitialData,
  statusOptions,
  createUser,
  editUser,
  deleteUser,
  deleteUsers,
  onLazyLoad,
  refreshUsers,
  loadError,
} = useUsers()
const { selectedUsers, bulkDeleteDialogVisible, isBulkDeleting, confirmBulkDelete } =
  useBulkUserDelete(deleteUsers)

const toast = useAppToast()
const userFormDialogVisible = ref(false)
const userSearchQuery = ref('')
const importDialogVisible = ref(false)
const isSavingUser = ref(false)
const deleteDialogVisible = ref(false)
const isDeletingUser = ref(false)
const userToDelete = ref<User | null>(null)
const editableUser = ref<User | null>(null)
const originalUser = ref<User | null>(null)
const isEditingUser = computed(() => originalUser.value !== null)
const userFormRef = ref<InstanceType<typeof UserForm> | null>(null)
const {
  historyDrawerVisible,
  historyData,
  loading: historyLoading,
  error: historyError,
  historySubject,
  loadHistory,
} = useHistory()
const CELL_FIELDS: UserCellField[] = ['name', 'email', 'team', 'designation', 'roles', 'isActive']

// Dialogs open immediately; role/team lists load in the background while the form is disabled
const lookupsLoading = ref(false)
let lookupsRequest: Promise<void> | null = null
const ensureLookupsLoaded = (): Promise<void> => {
  // Always re-sync so newly created roles/teams appear; only show the skeleton on first load
  const hasData = roles.value.length > 0 && teams.value.length > 0
  lookupsRequest ??= (async () => {
    lookupsLoading.value = !hasData
    try {
      await fetchInitialData()
    } finally {
      lookupsLoading.value = false
      lookupsRequest = null
    }
  })()
  return lookupsRequest
}

const onAddNewUser = async (): Promise<void> => {
  editableUser.value = null
  originalUser.value = null
  userFormDialogVisible.value = true
  userFormRef.value?.resetForm()
  await ensureLookupsLoaded()
}

const applyUserSearch = (query = userSearchQuery.value): void => {
  const search = query.trim()
  void onLazyLoad({
    first: 0,
    rows: pageSize.value,
    filters: search ? ({ search: { value: search } } as never) : undefined,
    sortField: null,
    sortOrder: null,
  })
}

const openImportDialog = async (): Promise<void> => {
  importDialogVisible.value = true
  await ensureLookupsLoaded()
}

const handleUserFormSubmit = async (payload: User): Promise<void> => {
  if (isSavingUser.value) return
  isSavingUser.value = true
  try {
    const success = await executeUserFormSubmit({
      payload,
      originalUser: originalUser.value,
      editableUser: editableUser.value,
      createUser,
      editUser,
      teams: teams.value,
      roles: roles.value,
      toast,
    })
    if (success) userFormDialogVisible.value = false
  } finally {
    isSavingUser.value = false
  }
}

const handleUserFormCancel = (): void => {
  userFormDialogVisible.value = false
  editableUser.value = null
  originalUser.value = null
}

const guards = useUserEditGuards(canUpdate, originalUser, selectedUsers)

const onEdit = async (row: User): Promise<void> => {
  originalUser.value = JSON.parse(JSON.stringify(row))
  editableUser.value = toEditableUser(row, teams.value)
  userFormDialogVisible.value = true
  await ensureLookupsLoaded()
  // Once teams arrive, re-resolve the team for the user still being edited
  if (originalUser.value?.id === row.id) editableUser.value = toEditableUser(row, teams.value)
}

const handleDeleteConfirmation = (row: User): void => {
  userToDelete.value = row
  deleteDialogVisible.value = true
}

const onPerformDelete = async (): Promise<void> => {
  if (!userToDelete.value || isDeletingUser.value) return
  isDeletingUser.value = true
  try {
    const success = await deleteUser(userToDelete.value)
    if (success) {
      deleteDialogVisible.value = false
      userToDelete.value = null
    }
  } finally {
    isDeletingUser.value = false
  }
}

const { columns, isStatusDisabled } = useUserColumns()

const showHistoryDrawer = async (row: User): Promise<void> => {
  await loadHistory('user', row.id, {
    kind: 'user',
    name: row.name,
    meta: [row.employeeId].filter(Boolean),
    roles: userRoleNames(row),
  })
}

const normalUserRoleId = computed((): string | null => {
  return roles.value.find((r) => r.label === 'Normal User')?.value ?? null
})

// Force a reflow of the tab header after a dialog closes so it repaints correctly
const reflowTabHeader = (): void => {
  const tabHeader = document.querySelector('.p-tablist') as HTMLElement | null
  if (!tabHeader) return
  tabHeader.style.display = 'none'
  void tabHeader.offsetHeight
  tabHeader.style.display = ''
}

watch(
  [userFormDialogVisible, deleteDialogVisible, importDialogVisible, bulkDeleteDialogVisible],
  (states) => {
    const anyOpen = states.some(Boolean)
    document.body.classList.toggle('no-scroll', anyOpen)
    if (!anyOpen) setTimeout(reflowTabHeader, 50)
  },
)

defineExpose({ onAddNewUser })
</script>

<template>
  <div class="min-w-0 h-full space-y-4">
    <AppDialog
      :draggable="false"
      v-model:visible="userFormDialogVisible"
      :header="isEditingUser ? 'Edit User' : 'Create User'"
      :style="{ width: 'min(50rem, calc(100vw - 2rem))' }"
      :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
      modal
      @hide="handleUserFormCancel"
    >
      <div class="relative flex max-h-[min(70vh,40rem)] flex-col overflow-y-auto">
        <UserForm
          class="flex-1 overflow-y-auto"
          ref="userFormRef"
          :roles="roles"
          :teams="teams"
          :initial-data="editableUser ?? undefined"
          :status-disabled="isEditingUser && originalUser ? isStatusDisabled(originalUser) : false"
          :editing-self="guards.isEditingSelf.value"
          :is-loading="isSavingUser || lookupsLoading"
          :show-skeleton="lookupsLoading"
          @submit="handleUserFormSubmit"
          @cancel="handleUserFormCancel"
        />
      </div>
      <template #footer>
        <DialogFooter
          @cancel="handleUserFormCancel"
          @submit="userFormRef?.onSubmit && userFormRef.onSubmit()"
          :saveLoading="isSavingUser"
          :saveDisabled="isSavingUser || lookupsLoading"
        />
      </template>
    </AppDialog>

    <UserImportDialog
      v-model:visible="importDialogVisible"
      :teams="teams"
      :teams-loading="lookupsLoading"
      @imported="refreshUsers"
    />

    <ConfirmDialog
      v-model:visible="deleteDialogVisible"
      message="Are you sure you want to delete this user?"
      :loading="isDeletingUser"
      @confirm="onPerformDelete"
    />
    <ConfirmDialog
      v-model:visible="bulkDeleteDialogVisible"
      :message="`Are you sure you want to delete the selected ${selectedUsers.length} users? This action cannot be undone.`"
      :confirmLabel="isBulkDeleting ? 'Deleting…' : 'Delete users'"
      :loading="isBulkDeleting"
      @confirm="confirmBulkDelete"
    />

    <BaseTable
      class="roles-users-table"
      :columns="columns"
      :rows="users"
      :totalRecords="totalRecords"
      :rowsPerPage="pageSize"
      :loading="isLoading"
      :statusOptions="statusOptions"
      :unremovableRoleId="normalUserRoleId"
      :selectable="canDelete"
      v-model:selectedRows="selectedUsers"
      :paginator="true"
      @lazy:load="onLazyLoad"
    >
      <template #table-header>
        <UsersTableToolbar
          v-model="userSearchQuery"
          :selected-count="selectedUsers.length"
          :can-create="canCreate"
          :can-delete="canDelete"
          @search="applyUserSearch"
          @bulk-delete="bulkDeleteDialogVisible = true"
          @import="openImportDialog"
          @new-user="onAddNewUser"
        />
      </template>
      <template #empty>
        <UsersTableEmpty :load-error="loadError" :searching="!!userSearchQuery.trim()" />
      </template>
      <template v-for="field in CELL_FIELDS" :key="field" #[`body-${field}`]="{ row }">
        <UserTableCell :field="field" :row="row as User" :role-options="roles" />
      </template>

      <template #actions="{ row }">
        <RecordActionMenu
          class="flex justify-start"
          :title="`Actions for ${row.name}`"
          :can-update="canUpdate"
          :edit-disabled-reason="guards.lockedReason(row as User)"
          :delete-disabled-reason="guards.lockedReason(row as User)"
          :can-delete="canDelete"
          :is-bulk-deleting="isBulkDeleting"
          :can-view-history="canViewHistory"
          @edit="onEdit(row as User)"
          @history="showHistoryDrawer(row as User)"
          @delete="handleDeleteConfirmation(row as User)"
        />
      </template>
    </BaseTable>
    <HistoryDrawer
      v-model:visible="historyDrawerVisible"
      :historyData="historyData"
      :loading="historyLoading"
      :error="historyError"
      title="User History"
      :subject="historySubject"
    />
  </div>
</template>

<style scoped>
.roles-users-table :deep(.p-datatable-tbody > tr > td),
.roles-users-table :deep(.p-datatable-tbody > tr > td *) {
  font-weight: 400 !important;
}
</style>
