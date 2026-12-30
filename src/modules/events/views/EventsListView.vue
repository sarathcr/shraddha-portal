<script setup lang="ts">
import {
  AppBadge,
  AppButton,
  AppConfirmPopup,
  AppToast,
  BaseTable,
  ConfirmDialog,
  NoData,
  PageLayout,
  RecordActionMenu,
  TruncatedText,
  TableSearch,
  ViewModeToggle,
  AppTabs,
  AppTabList,
  AppAlert,
  AdvancedFilter,
  AdvancedFilterButton,
} from '@/shared/components'
import { useHasList } from '@/shared/composables/useHasList'
import { countActiveFilters } from '@/shared/composables/useAdvancedFilter'
import EventCommitteeSelector from '../components/EventCommitteeSelector.vue'
import EventsCardGrid from '../components/EventsCardGrid.vue'
import { useEventsListView } from '../composables/useEventsListView'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'

const {
  canCreate,
  canCreateEvent,
  canUpdate,
  canDelete,
  deleteDialogVisible,
  eventTypeName,
  selectedCommitteeId,
  committees,
  committeesLoading,
  openCreateEventDialog,
  onStatusTabChange,
  navigateToDetail,
  handleDeleteConfirmation,
  onDeleteEvent,
  handleCommitteeChange,
  handleCardDelete,
  loading,
  error,
  totalRecords,
  pageSize,
  pageNumber,
  goToPage,
  tableKey,
  onLazyLoad,
  retry,
  searchQuery,
  applySearch,
  selectedStatus,
  viewMode,
  statusTabs,
  columns,
  tableRows,
  filteredEvents,
  handleEditEvent,
  handleCardEdit,
  selectedCommittee,
  advancedFilterFields,
  advancedFilterValues,
  advancedFilterVisible,
  advancedFilterLoading,
  applyAdvancedFilters,
} = useEventsListView()

const hasList = useHasList({
  isSettled: () => !loading.value && !committeesLoading.value && !error.value,
  isEmpty: () => filteredEvents.value.length === 0 && totalRecords.value === 0,
  isFiltered: () =>
    Boolean(searchQuery.value.trim()) ||
    selectedStatus.value !== 'All' ||
    countActiveFilters(advancedFilterFields.value, advancedFilterValues.value) > 0,
})
</script>

<template>
  <PageLayout :title="eventTypeName || 'Events'">
    <template v-if="committees.length" #actions>
      <EventCommitteeSelector
        v-model="selectedCommitteeId"
        :committees="committees"
        @change="handleCommitteeChange"
      />
    </template>

    <AppToast />
    <AppConfirmPopup class="mx-4" />
    <ConfirmDialog
      v-model:visible="deleteDialogVisible"
      title="Confirm Deletion"
      message="Are you sure you want to delete this event? This action cannot be undone."
      confirm-label="Delete"
      cancel-label="Cancel"
      @confirm="onDeleteEvent"
    />
    <div
      class="events__content w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <div class="block w-full min-h-12 border-b border-neutral-divider bg-neutral-surface">
        <AppTabs
          :value="selectedStatus"
          scrollable
          data-testid="event-status-tabs"
          class="block w-full"
          @update:value="onStatusTabChange"
        >
          <AppTabList :tabs="statusTabs" :selected-value="selectedStatus" :disabled="!hasList" />
        </AppTabs>
      </div>

      <header
        class="flex flex-col gap-3.5 border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <TableSearch
              v-if="hasList"
              v-model="searchQuery"
              input-id="event-search-input"
              placeholder="Search events"
              @search="applySearch"
            />
          </div>

          <div class="flex shrink-0 items-center gap-3 self-end sm:self-auto">
            <AdvancedFilterButton
              v-if="hasList"
              :fields="advancedFilterFields"
              :model-value="advancedFilterValues"
              @click="advancedFilterVisible = true"
            />
            <ViewModeToggle v-model="viewMode" :disabled="!hasList" />

            <AppButton
              v-if="canCreate"
              data-testid="create-event-btn"
              label="Create Event"
              icon="pi pi-plus"
              variant="primary"
              :disabled="!canCreateEvent || committees.length === 0"
              @click="openCreateEventDialog"
            />
          </div>
        </div>

        <AppAlert
          v-if="canCreate && !committeesLoading && !loading && committees.length === 0"
          tone="info"
          message="An active committee is required to create an event."
          class="w-full"
          data-testid="no-active-committee-note"
        />
        <AppAlert
          v-else-if="
            canCreate && !committeesLoading && !loading && selectedCommittee && !canCreateEvent
          "
          tone="info"
          message="Events cannot be created for an inactive committee."
          class="w-full"
          data-testid="inactive-committee-note"
        />
      </header>

      <ListErrorState
        v-if="error && !(loading || committeesLoading)"
        :message="error"
        test-id="events-error-state"
        @retry="retry"
      />

      <NoData
        v-else-if="!(loading || committeesLoading) && filteredEvents.length === 0"
        data-testid="empty-events-state"
      />

      <div v-else-if="viewMode === 'table'" data-testid="events-table-wrapper">
        <BaseTable
          :key="tableKey"
          :columns="columns"
          :rows="tableRows"
          :totalRecords="totalRecords"
          :rowsPerPage="pageSize"
          :loading="loading || committeesLoading === true"
          :lazy="true"
          :rowClickable="true"
          :paginator="true"
          data-testid="events-base-table"
          @lazy:load="onLazyLoad"
          @row-click="(row) => navigateToDetail(row.id as string)"
        >
          <template #body-name="{ row }">
            <div class="flex flex-col">
              <TruncatedText
                :text="row.name"
                class="font-poppins text-role-label font-semibold text-neutral-text hover:text-brand-primary transition-colors cursor-pointer"
                @click.stop="navigateToDetail(row.id)"
              />
            </div>
          </template>

          <template #body-startDateTime="{ row }">
            <span class="font-poppins text-role-label text-neutral-text-secondary">
              {{ row.startDateTime }}
            </span>
          </template>

          <template #body-endDateTime="{ row }">
            <span class="font-poppins text-role-label text-neutral-text-secondary">
              {{ row.endDateTime }}
            </span>
          </template>

          <template #body-status="{ row }">
            <AppBadge
              :value="row.status"
              :tone="
                row.status === 'Cancelled'
                  ? 'danger'
                  : row.status === 'Completed' || row.status === 'Ongoing'
                    ? 'success'
                    : row.status === 'Scheduled'
                      ? 'brand'
                      : 'warning'
              "
              size="sm"
            />
          </template>

          <!-- View-only users open details by clicking the row, so no actions column -->
          <template v-if="canUpdate || canDelete" #actions="{ row }">
            <RecordActionMenu
              :title="`Actions for ${row.name}`"
              :data-testid="`actions-event-${row.id ?? row.name}`"
              can-view
              :can-update="canUpdate && !['Completed', 'Cancelled'].includes(row.status)"
              :can-delete="canDelete"
              @view="navigateToDetail(row.id)"
              @edit="handleEditEvent(row)"
              @delete="handleDeleteConfirmation(row as Record<string, unknown>)"
            />
          </template>
        </BaseTable>
      </div>

      <EventsCardGrid
        v-else
        :events="filteredEvents"
        :loading="loading || committeesLoading === true"
        :can-update="canUpdate"
        :can-delete="canDelete"
        :page-number="pageNumber"
        :page-size="pageSize"
        :total-records="totalRecords"
        @view="navigateToDetail"
        @edit="handleCardEdit"
        @delete="handleCardDelete"
        @page-change="goToPage"
      />
    </div>

    <AdvancedFilter
      v-model:visible="advancedFilterVisible"
      v-model="advancedFilterValues"
      :fields="advancedFilterFields"
      :loading="advancedFilterLoading"
      title="Filter events"
      @apply="applyAdvancedFilters"
      @reset="applyAdvancedFilters"
    />
  </PageLayout>
</template>
