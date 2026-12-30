<script setup lang="ts">
import {
  AppBadge,
  AppCard,
  AppCardGrid,
  AppTabList,
  AppTabs,
  BaseTable,
  NoData,
  PageLayout,
  TableSearch,
  TruncatedText,
  ViewModeToggle,
} from '@/shared/components'
import type { ColumnDef } from '@/shared/types/baseTable.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'
import { useActivityList } from '../composables/useActivityList'
import { ACTIVITY_TABS, activityDisplay, toActivityCard } from '../utils/activityDisplay'

const COLUMNS: ColumnDef[] = [
  { key: 'title', label: 'Activity', sortable: true },
  { key: 'type', label: 'Type', sortable: true },
  { key: 'occurredAt', label: 'Date & Time', sortable: true },
]

const {
  loading,
  error,
  hasList,
  selectedType,
  searchQuery,
  applySearch,
  viewMode,
  filteredActivities,
  tableKey,
  retry,
} = useActivityList()

const onTabChange = (value: string | number): void => {
  selectedType.value = String(value) as typeof selectedType.value
}
</script>

<template>
  <PageLayout
    title="Recent Activity"
    subtitle="Latest requests, approvals and updates"
    back-label="Back to Dashboard"
    back-to="/dashboard"
  >
    <div
      class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <AppTabs :value="selectedType" @update:value="onTabChange">
        <AppTabList :tabs="ACTIVITY_TABS" :selected-value="selectedType" :disabled="!hasList" />
      </AppTabs>

      <header
        class="flex flex-col justify-between gap-3 border-b border-neutral-divider bg-neutral-surface p-4 sm:flex-row sm:items-center sm:px-6 sm:py-4"
      >
        <TableSearch
          v-if="hasList"
          v-model="searchQuery"
          input-id="activity-search-input"
          placeholder="Search activity"
          @search="applySearch"
        />
        <ViewModeToggle
          v-model="viewMode"
          :disabled="!hasList"
          class="shrink-0 self-end sm:ml-auto sm:self-auto"
        />
      </header>

      <ListErrorState
        v-if="error"
        :message="error"
        test-id="activities-error-state"
        @retry="retry"
      />

      <NoData
        v-else-if="!loading && filteredActivities.length === 0"
        data-testid="empty-activities-state"
      />

      <BaseTable
        v-else-if="viewMode === 'table'"
        :key="tableKey"
        :columns="COLUMNS"
        :rows="filteredActivities"
        :total-records="filteredActivities.length"
        :rows-per-page="10"
        :loading="loading"
        :lazy="false"
        paginator
        data-testid="activities-table"
      >
        <template #body-title="{ row }">
          <div class="flex flex-col">
            <TruncatedText
              :text="row.title"
              max-width="36rem"
              class="font-poppins text-role-label font-semibold text-neutral-text"
            />
            <TruncatedText
              v-if="row.detail"
              :text="row.detail"
              max-width="36rem"
              class="font-poppins text-role-caption text-neutral-text-muted"
            />
          </div>
        </template>
        <template #body-type="{ row }">
          <AppBadge
            :value="activityDisplay(row.type).label"
            :tone="activityDisplay(row.type).badge"
            size="sm"
          />
        </template>
        <template #body-occurredAt="{ row }">
          <span
            class="whitespace-nowrap font-poppins text-role-label text-neutral-text-secondary"
            >{{ formatDateTimeIST(row.occurredAt) }}</span
          >
        </template>
      </BaseTable>

      <div v-else data-testid="activities-card-grid" class="bg-neutral-background/30 p-4 sm:p-6">
        <AppCardGrid :loading="loading">
          <AppCard
            v-for="item in filteredActivities"
            :key="item.id"
            v-bind="toActivityCard(item)"
            test-id-prefix="activity-card"
          />
        </AppCardGrid>
      </div>
    </div>
  </PageLayout>
</template>
