<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, ref, watch } from 'vue'
import {
  AppBadge,
  AppButton,
  AppDialog,
  AppToast,
  BaseTable,
  ConfirmDialog,
  DialogFooter,
  HistoryDrawer,
  NoData,
  PageLayout,
  RecordActionMenu,
  TruncatedText,
} from '@/shared/components'
import type { ColumnDef, RowData } from '@/shared/types/baseTable.model'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import RequestTypeForm from '../components/RequestTypeForm.vue'
import { useRequestTypes } from '../composables/useRequestTypes'
import { useRequestTypeActions } from '../composables/useRequestTypeActions'
import { useRequestTypeHistory } from '../composables/useRequestTypeHistory'
import type { RequestType, RequestTypePayload } from '../types/requestType.types'

const MODULE_ID = MODULE_IDS.RequestTypes
const { canCreate, canRead, canUpdate, canDelete } = useModulePermissions(MODULE_ID)
const { rows, loading, loadError, totalRecords, pageSize, onLazyLoad, reload } = useRequestTypes()
const { saving, saveError, save, remove } = useRequestTypeActions(reload)
const {
  historyDrawerVisible,
  historyData,
  loading: historyLoading,
  error: historyError,
  historySubject,
  showHistory,
} = useRequestTypeHistory()

const hasNoTypes = computed(
  () => !loading.value && !loadError.value && rows.value.length === 0 && totalRecords.value === 0,
)

const columns: ColumnDef[] = [
  { label: 'Name', key: 'name' },
  { label: 'Description', key: 'description' },
  { label: 'Event Type', key: 'requiresEventLogistics' },
  { label: 'Status', key: 'isActive' },
]

const formVisible = ref(false)
const formRef = ref<InstanceType<typeof RequestTypeForm> | null>(null)
const editing = ref<RequestType | null>(null)
const deleteVisible = ref(false)
const deleting = ref(false)
const toDelete = ref<RequestType | null>(null)

const openCreate = (): void => {
  editing.value = null
  saveError.value = null
  formVisible.value = true
}
const openEdit = (row: RowData): void => {
  editing.value = row as RequestType
  saveError.value = null
  formVisible.value = true
}
const onSubmit = async (payload: RequestTypePayload): Promise<void> => {
  if (await save(payload, editing.value?.id)) formVisible.value = false
}
const askDelete = (row: RowData): void => {
  toDelete.value = row as RequestType
  deleteVisible.value = true
}
const confirmDelete = async (): Promise<void> => {
  if (!toDelete.value || deleting.value) return
  deleting.value = true
  try {
    await remove(toDelete.value)
  } finally {
    deleting.value = false
    deleteVisible.value = false
    toDelete.value = null
  }
}

watch([formVisible, deleteVisible], ([form, del]) => {
  document.body.classList.toggle('no-scroll', form || del)
})
</script>

<template>
  <AppToast position="top-right" />
  <PageLayout title="Request Types">
    <div
      class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <AppDialog
        v-model:visible="formVisible"
        :draggable="false"
        :header="editing ? 'Edit Request Type' : 'Create Request Type'"
        :style="{ width: 'min(50rem, calc(100vw - 2rem))' }"
        :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
        modal
      >
        <div
          v-if="formVisible"
          class="relative flex max-h-[min(70vh,40rem)] flex-col overflow-y-auto"
        >
          <RequestTypeForm
            ref="formRef"
            class="flex-1 overflow-y-auto"
            :initialData="editing"
            :saving="saving"
            :serverError="saveError"
            @submit="onSubmit"
          />
        </div>
        <template #footer>
          <DialogFooter
            :saveLoading="saving"
            :saveDisabled="saving"
            @cancel="formVisible = false"
            @submit="formRef?.onSubmit()"
          />
        </template>
      </AppDialog>
      <ConfirmDialog
        v-model:visible="deleteVisible"
        message="Are you sure you want to delete this request type?"
        :loading="deleting"
        @confirm="confirmDelete"
      />
      <header
        v-if="canCreate"
        class="flex min-h-[72px] items-center justify-end border-b border-neutral-divider p-4 sm:px-6"
      >
        <AppButton
          label="Create Request Type"
          icon="pi pi-plus"
          data-testid="create-request-type"
          @click="openCreate"
        />
      </header>
      <NoData v-if="hasNoTypes" />
      <!-- Hidden, not removed: the table requests its first page when it mounts -->
      <BaseTable
        v-show="!hasNoTypes"
        class="request-types-table"
        :columns="columns"
        :rows="rows"
        :totalRecords="totalRecords"
        :rowsPerPage="pageSize"
        :loading="loading"
        :paginator="true"
        @lazy:load="onLazyLoad"
      >
        <template #empty>
          <div
            v-if="loadError"
            class="p-6 text-center text-role-body text-semantic-error"
            role="alert"
          >
            {{ loadError }}
          </div>
          <NoData v-else />
        </template>
        <template #body-description="{ row }">
          <TruncatedText :text="row.description?.trim() || '-'" />
        </template>
        <template #body-requiresEventLogistics="{ row }">
          <AppBadge
            :value="row.requiresEventLogistics ? 'Scheduled' : 'General'"
            :tone="row.requiresEventLogistics ? 'brand' : 'neutral'"
          />
        </template>
        <template #body-isActive="{ row }">
          <AppBadge
            :value="row.isActive ? 'Active' : 'Inactive'"
            :tone="row.isActive ? 'success' : 'neutral'"
          />
        </template>
        <template #actions="{ row }">
          <RecordActionMenu
            class="flex justify-start"
            :title="`Actions for ${row.name}`"
            :can-update="canUpdate"
            :can-view-history="canRead"
            :can-delete="canDelete"
            @edit="openEdit(row)"
            @history="showHistory(row as RequestType)"
            @delete="askDelete(row)"
          />
        </template>
      </BaseTable>
      <HistoryDrawer
        v-model:visible="historyDrawerVisible"
        :historyData="historyData"
        :loading="historyLoading"
        :error="historyError"
        title="Request Type History"
        :subject="historySubject"
      />
    </div>
  </PageLayout>
</template>

<style scoped>
.request-types-table :deep(.p-datatable-tbody > tr > td),
.request-types-table :deep(.p-datatable-tbody > tr > td *) {
  font-weight: 400 !important;
}
</style>
