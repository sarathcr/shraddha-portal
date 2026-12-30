<script setup lang="ts">
import {
  AppBadge,
  AppButton,
  AppFloatLabel,
  AppSelect,
  AppTabList,
  AppTabs,
  BaseTable,
  AppCard,
  AppCardGrid,
  PageLayout,
  RecordActionMenu,
  TableSearch,
  ViewModeToggle,
  NoData,
  TruncatedText,
} from '@/shared/components'
import { requestStatusTone, statusLabel } from '@/modules/request-management/utils/statusBadge'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'
import { toApprovalCard } from '@/modules/request-management/utils/requestCardMapper'
import { useApprovalList } from '@/modules/request-management/composables/useApprovalList'

const {
  hasList,
  loading,
  error,
  totalRecords,
  pageSize,
  tableKey,
  onLazyLoad,
  retry,
  searchQuery,
  applySearch,
  selectedStatus,
  selectedRequester,
  viewMode,
  currentApprover,
  mockApproverUsers,
  showRoleSwitcher,
  statusTabs,
  requesterSelectOptions,
  columns,
  tableRows,
  filteredApprovals,
  navigateToDetail,
} = useApprovalList()

const onStatusTabChange = (value: string | number): void => {
  selectedStatus.value = String(value) as typeof selectedStatus.value
}
</script>

<template>
  <PageLayout title="Approvals">
    <div
      class="approvals__content w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <!-- Status filter, using the shared tab strip -->
      <AppTabs :value="selectedStatus" @update:value="onStatusTabChange">
        <AppTabList :tabs="statusTabs" :selected-value="selectedStatus" :disabled="!hasList" />
      </AppTabs>

      <header
        class="flex flex-col gap-3.5 border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
      >
        <!-- Search and requester filter on the left, approver switcher and view mode on the right -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <TableSearch
              v-if="hasList"
              v-model="searchQuery"
              input-id="approval-search-input"
              placeholder="Search approvals"
              @search="applySearch"
            />
            <AppFloatLabel v-if="hasList" variant="on" class="w-full sm:w-52 sm:shrink-0">
              <AppSelect
                v-model="selectedRequester"
                input-id="approval-requester-filter"
                :options="requesterSelectOptions"
                option-label="label"
                option-value="value"
                filter
                filter-placeholder="Search requesters"
                size="normal"
                class="w-full"
                data-testid="filter-requester-select"
              />
              <label for="approval-requester-filter">Requested by</label>
            </AppFloatLabel>
          </div>

          <div
            data-testid="approvals-toolbar-actions"
            class="flex w-full shrink-0 items-center justify-end gap-3 sm:w-auto"
          >
            <!-- Approver switcher, mock mode only -->
            <AppFloatLabel
              v-if="showRoleSwitcher"
              variant="on"
              class="min-w-0 flex-1 sm:w-56 sm:flex-none"
            >
              <AppSelect
                v-model="currentApprover"
                input-id="approver-role-select"
                :options="mockApproverUsers"
                option-label="name"
                size="normal"
                class="w-full"
                data-testid="approver-role-select"
              >
                <template #option="slotProps">
                  <div class="flex flex-col py-0.5 font-poppins">
                    <span class="text-role-label font-semibold text-neutral-text">{{
                      (slotProps as any).option.name
                    }}</span>
                    <span class="text-role-caption text-neutral-text-muted"
                      >{{ (slotProps as any).option.email }} &bull;
                      {{ (slotProps as any).option.department }}</span
                    >
                  </div>
                </template>
              </AppSelect>
              <label for="approver-role-select">Logged in as</label>
            </AppFloatLabel>

            <ViewModeToggle v-model="viewMode" :disabled="!hasList" />
          </div>
        </div>
      </header>

      <!-- Failed Load: must not read as an empty result -->
      <ListErrorState
        v-if="error"
        :message="error"
        test-id="approvals-error-state"
        @retry="retry"
      />

      <!-- Empty State -->
      <NoData
        v-else-if="!loading && filteredApprovals.length === 0"
        data-testid="empty-approvals-state"
      />

      <!-- Table View -->
      <div v-else-if="viewMode === 'table'" data-testid="approvals-table-wrapper">
        <BaseTable
          :key="tableKey"
          :columns="columns"
          :rows="tableRows"
          :totalRecords="totalRecords"
          :rowsPerPage="pageSize"
          :loading="loading"
          :lazy="true"
          :rowClickable="true"
          :paginator="true"
          data-testid="approvals-base-table"
          @lazy:load="onLazyLoad"
          @row-click="(row) => navigateToDetail(row.id as string)"
        >
          <template #body-title="{ row }">
            <div class="flex flex-wrap items-center gap-x-shr-sm gap-y-shr-xs">
              <TruncatedText
                :text="row.title"
                role="link"
                tabindex="0"
                :data-testid="`approval-title-${row.id}`"
                class="font-poppins text-role-label font-semibold text-neutral-text hover:text-brand-primary transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                @click.stop="navigateToDetail(row.id)"
                @keydown.enter.stop.prevent="navigateToDetail(row.id)"
              />
              <AppBadge
                v-if="row.requestKind === 'FundTransfer'"
                value="Fund Transfer"
                tone="brand"
                size="sm"
                :data-testid="`fund-transfer-tag-${row.id}`"
              />
            </div>
          </template>

          <template #body-createdBy="{ row }">
            <div class="flex flex-col">
              <TruncatedText
                :text="row.createdBy"
                class="font-poppins text-role-label font-medium text-neutral-text"
              />
              <TruncatedText
                v-if="row.creatorEmail"
                :text="row.creatorEmail"
                class="font-poppins text-role-caption text-neutral-text-muted"
              />
            </div>
          </template>

          <template #body-createdAtFormatted="{ row }">
            <span class="font-poppins text-role-label text-neutral-text-secondary">
              {{ row.createdAtFormatted }}
            </span>
          </template>

          <template #body-status="{ row }">
            <AppBadge
              :value="statusLabel(row.status)"
              :tone="requestStatusTone(row.status)"
              size="sm"
            />
          </template>
        </BaseTable>
      </div>

      <!-- Card View -->
      <div v-else data-testid="approvals-card-grid" class="bg-neutral-background/30 p-4 sm:p-6">
        <AppCardGrid :loading="loading" skeleton-has-footer>
          <AppCard
            v-for="req in filteredApprovals"
            :key="req.id"
            v-bind="toApprovalCard(req)"
            clickable
            test-id-prefix="approval-card"
            :data-testid="`approval-card-${req.id}`"
            @click="navigateToDetail(req.id)"
          >
            <template v-if="req.requestKind === 'FundTransfer'" #subtitle>
              <AppBadge
                value="Fund Transfer"
                tone="brand"
                size="sm"
                :data-testid="`fund-transfer-tag-${req.id}`"
              />
            </template>
            <template #actions>
              <RecordActionMenu
                :title="`Actions for ${req.title}`"
                :data-testid="`actions-approval-card-${req.id}`"
                can-view
                @view="navigateToDetail(req.id)"
              />
            </template>
            <template #footer>
              <AppButton
                label="Review"
                size="small"
                variant="primary"
                :data-testid="`approval-card-review-${req.id}`"
                @click="navigateToDetail(req.id)"
              />
            </template>
          </AppCard>
        </AppCardGrid>
      </div>
    </div>
  </PageLayout>
</template>
