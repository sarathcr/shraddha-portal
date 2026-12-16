<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import {
  AppButton,
  AppConfirmPopup,
  AppDialog,
  AppToast,
  BaseTable,
  ConfirmDialog,
  PageLayout,
  RecordActionMenu,
  AppBadge,
  HistoryDrawer,
} from '@/shared/components'
import type { RowData } from '@/shared/types/baseTable.model'

import { ref } from 'vue'
import type { EventType } from '@/modules/events/types/eventType.model'
import EventTypeForm from '../components/EventTypeForm.vue'
import { useEventType } from '../composables/useEventType'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { useEventTypeHistory } from '../composables/useEventTypeHistory'

const MODULE_ID = MODULE_IDS.EventTypes
const { canCreate, canUpdate, canDelete, canRead: canViewHistory } = useModulePermissions(MODULE_ID)

const {
  isLoading,
  columns,
  eventTypes,
  fetchInitialData,
  deleteEventType,
  totalRecords,
  pageSize,
  onLazyLoad,
} = useEventType()

const {
  historyDrawerVisible,
  historyData,
  loading: historyLoading,
  error: historyError,
  historySubject,
  showHistory,
} = useEventTypeHistory()

const userFormDialogVisible = ref(false)
const deleteDialogVisible = ref(false)
const eventTypeToDelete = ref<EventType | null>(null)
const formMode = ref<'create' | 'edit'>('create')
const selectedEventType = ref<EventType | null>(null)
const isDeletingEventType = ref(false)

const openCreateEventTypeDialog = (): void => {
  formMode.value = 'create'
  selectedEventType.value = null
  userFormDialogVisible.value = true
}

const handlEventTypeFormSubmit = async (): Promise<void> => {
  userFormDialogVisible.value = false
  await fetchInitialData()
}

const handleEventTypeFormCancel = (): void => {
  userFormDialogVisible.value = false
}
const handleDeleteConfirmation = (row: RowData): void => {
  eventTypeToDelete.value = row as EventType
  deleteDialogVisible.value = true
}

const onDeleteEventType = async (): Promise<void> => {
  if (!eventTypeToDelete.value || isDeletingEventType.value) return
  isDeletingEventType.value = true
  try {
    const success = await deleteEventType(eventTypeToDelete.value)
    if (success) {
      deleteDialogVisible.value = false
      eventTypeToDelete.value = null
    }
  } finally {
    isDeletingEventType.value = false
  }
}

const onEditEvent = (row: EventType): void => {
  formMode.value = 'edit'
  selectedEventType.value = { ...row }
  userFormDialogVisible.value = true
}
</script>

<template>
  <PageLayout title="Event Types">
    <div class="space-y-4 h-full">
      <div class="h-full bg-white">
        <AppToast position="top-right" />
        <AppConfirmPopup class="mx-4" />
        <AppDialog
          class="m-4"
          v-model:visible="userFormDialogVisible"
          :header="formMode === 'create' ? 'Create EventType' : 'Edit EventType'"
          :draggable="false"
          :style="{ width: 'min(50rem, calc(100vw - 2rem))' }"
          :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
          modal
          @hide="handleEventTypeFormCancel"
        >
          <EventTypeForm
            :mode="formMode"
            :initial-data="formMode === 'edit' ? (selectedEventType ?? undefined) : undefined"
            @cancel="handleEventTypeFormCancel"
            @submit="handlEventTypeFormSubmit"
          />
        </AppDialog>
        <ConfirmDialog
          v-model:visible="deleteDialogVisible"
          message="Are you sure you want to delete this EventType?"
          :loading="isDeletingEventType"
          @confirm="onDeleteEventType"
        />
        <section
          class="w-full min-w-0 overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
        >
          <BaseTable
            :columns="columns"
            :rows="eventTypes"
            :totalRecords="totalRecords"
            :rowsPerPage="pageSize"
            :loading="isLoading"
            @lazy:load="onLazyLoad"
            :paginator="true"
          >
            <template #table-header>
              <div class="flex w-full items-center justify-end">
                <AppButton
                  v-if="canCreate"
                  label="New Event Type"
                  icon="pi pi-plus"
                  @click="openCreateEventTypeDialog"
                />
              </div>
            </template>
            <template #actions="{ row }">
              <RecordActionMenu
                :title="`Actions for ${row.eventTypeName ?? row.name}`"
                :data-testid="`actions-event-type-${row.id ?? row.eventTypeName ?? row.name}`"
                :can-update="canUpdate"
                :can-view-history="canViewHistory"
                :can-delete="canDelete"
                @edit="onEditEvent(row as EventType)"
                @history="showHistory(row as EventType)"
                @delete="handleDeleteConfirmation(row)"
              />
            </template>
            <template #body-isCustom="{ value }">
              <AppBadge
                :value="value ? 'From Request' : 'Direct Creation'"
                :tone="value ? 'brand' : 'neutral'"
                size="sm"
              />
            </template>
          </BaseTable>
        </section>
        <ConfirmDialog
          v-model:visible="deleteDialogVisible"
          message="Are you sure you want to delete this EventType?"
          :loading="isDeletingEventType"
          @confirm="onDeleteEventType"
        />
        <HistoryDrawer
          v-model:visible="historyDrawerVisible"
          :historyData="historyData"
          :loading="historyLoading"
          :error="historyError"
          title="Event Type History"
          :subject="historySubject"
        />
      </div>
    </div>
  </PageLayout>
</template>
