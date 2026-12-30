<script setup lang="ts">
import {
  AppAlert,
  AppButton,
  AppFloatLabel,
  AppSelect,
  AppTabList,
  AppTabs,
  AppBadge,
  AppToast,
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
import { toRequestCard } from '@/modules/request-management/utils/requestCardMapper'
import { useRequestList } from '@/modules/request-management/composables/useRequestList'
import { useRequestTypeOptions } from '@/modules/request-management/composables/useRequestTypeOptions'
import RequestDeleteDialog from '@/modules/request-management/components/RequestDeleteDialog.vue'
import { computed } from 'vue'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { isAdminRole } from '@/shared/utils/roleBadge'
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import {
  BOTH_MISSING_MESSAGE,
  TYPES_AND_COMMITTEE_REQUIRED_NOTE,
  TYPES_REQUIRED_NOTE,
  useRequestEligibility,
} from '@/modules/request-management/composables/useRequestEligibility'
import { useRequestRowActions } from '@/modules/request-management/composables/useRequestRowActions'

const { canCreate } = useModulePermissions(MODULE_IDS.Requests)
const { isEligible, eligibilityMessage } = useRequestEligibility(canCreate)

// A request needs a type, so without an active one there is nothing to create
const { isLoadingTypes, hasNoActiveTypes } = useRequestTypeOptions()
// Names the committee too when it is also missing
const typesNote = computed(() =>
  eligibilityMessage.value === BOTH_MISSING_MESSAGE
    ? TYPES_AND_COMMITTEE_REQUIRED_NOTE
    : TYPES_REQUIRED_NOTE,
)

// Admins see every user's requests, so only they need the search and requester filter
const permissionStore = usePermissionStore()
const isAdmin = computed(() => permissionStore.userRoles.some(isAdminRole))

const {
  hasList,
  loading,
  error,
  totalRecords,
  pageSize,
  firstRow,
  tableKey,
  onLazyLoad,
  retry,
  searchQuery,
  applySearch,
  selectedStatus,
  selectedRequester,
  viewMode,
  statusTabs,
  requesterSelectOptions,
  columns,
  tableRows,
  filteredRequests,
  navigateToCreate,
  navigateToDetail,
  reloadAfterDelete,
} = useRequestList()

const {
  pendingDelete,
  isDeleting,
  confirmDelete,
  dismissDelete,
  showsEdit,
  showsDelete,
  editRequest,
  deleteRequest,
} = useRequestRowActions({ onDeleted: reloadAfterDelete, onStale: reloadAfterDelete })

const onStatusTabChange = (value: string | number): void => {
  selectedStatus.value = String(value) as typeof selectedStatus.value
}
</script>

<template>
  <PageLayout title="Requests">
    <AppToast />
    <div
      class="requests__content w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <!-- Status filter, using the shared tab strip -->
      <AppTabs :value="selectedStatus" @update:value="onStatusTabChange">
        <AppTabList :tabs="statusTabs" :selected-value="selectedStatus" :disabled="!hasList" />
      </AppTabs>

      <header
        class="flex flex-col gap-3.5 border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
      >
        <!-- Top Row: Search on left, View Mode & New Request on right -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <TableSearch
              v-if="isAdmin && hasList"
              v-model="searchQuery"
              input-id="request-search-input"
              placeholder="Search requests"
              @search="applySearch"
            />
            <AppFloatLabel
              v-if="isAdmin && hasList"
              variant="on"
              class="w-full sm:w-52 sm:shrink-0"
            >
              <AppSelect
                v-model="selectedRequester"
                input-id="request-requester-filter"
                :options="requesterSelectOptions"
                option-label="label"
                option-value="value"
                filter
                filter-placeholder="Search requesters"
                size="normal"
                class="w-full"
                data-testid="filter-requester-select"
              />
              <label for="request-requester-filter">Requested by</label>
            </AppFloatLabel>
          </div>

          <div class="flex shrink-0 items-center gap-3 self-end sm:self-auto">
            <ViewModeToggle v-model="viewMode" :disabled="!hasList" />

            <AppButton
              v-if="canCreate"
              data-testid="create-request-btn"
              label="New Request"
              icon="pi pi-plus"
              variant="primary"
              :disabled="!isEligible || isLoadingTypes || hasNoActiveTypes"
              @click="navigateToCreate"
            />
          </div>
        </div>

        <AppAlert
          v-if="canCreate && eligibilityMessage && !hasNoActiveTypes"
          tone="info"
          :message="eligibilityMessage"
          class="w-full"
          data-testid="request-eligibility-note"
        />
        <AppAlert
          v-if="canCreate && hasNoActiveTypes"
          tone="info"
          :message="typesNote"
          class="w-full"
          data-testid="no-request-types-note"
        />
      </header>

      <!-- Failed Load: must not read as an empty result -->
      <ListErrorState v-if="error" :message="error" test-id="requests-error-state" @retry="retry" />

      <!-- Empty State -->
      <NoData
        v-else-if="!loading && filteredRequests.length === 0"
        data-testid="empty-requests-state"
      />

      <!-- Table View Presentation -->
      <div v-else-if="viewMode === 'table'" data-testid="requests-table-wrapper">
        <BaseTable
          :key="tableKey"
          :columns="columns"
          :rows="tableRows"
          :totalRecords="totalRecords"
          :rowsPerPage="pageSize"
          :initial-first="firstRow"
          :loading="loading"
          :lazy="true"
          :rowClickable="true"
          :paginator="true"
          data-testid="requests-base-table"
          @lazy:load="onLazyLoad"
          @row-click="(row) => navigateToDetail(row.id as string)"
        >
          <template #body-title="{ row }">
            <div class="flex flex-col">
              <TruncatedText
                :text="row.title"
                class="font-poppins text-role-label font-semibold text-neutral-text hover:text-brand-primary transition-colors cursor-pointer"
                @click.stop="navigateToDetail(row.id)"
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

          <!-- Only "View details" on every row: the row click already opens it, so no actions column -->
          <template v-if="tableRows.some((r) => showsEdit(r) || showsDelete(r))" #actions="{ row }">
            <RecordActionMenu
              :title="`Actions for ${row.title}`"
              :data-testid="`actions-req-${row.id}`"
              can-view
              :can-update="showsEdit(row)"
              :can-delete="showsDelete(row)"
              @view="navigateToDetail(row.id)"
              @edit="editRequest(row)"
              @delete="deleteRequest(row)"
            />
          </template>
        </BaseTable>
      </div>

      <!-- Card View Presentation -->
      <div v-else data-testid="requests-card-grid" class="bg-neutral-background/30 p-4 sm:p-6">
        <AppCardGrid :loading="loading">
          <AppCard
            v-for="req in filteredRequests"
            :key="req.id"
            v-bind="toRequestCard(req)"
            clickable
            test-id-prefix="request-card"
            :data-testid="`request-card-${req.id}`"
            @click="navigateToDetail(req.id)"
          >
            <template #actions>
              <!-- Same menu as the table row -->
              <RecordActionMenu
                :title="`Actions for ${req.title}`"
                :data-testid="`actions-req-card-${req.id}`"
                can-view
                :can-update="showsEdit(req)"
                :can-delete="showsDelete(req)"
                @view="navigateToDetail(req.id)"
                @edit="editRequest(req)"
                @delete="deleteRequest(req)"
              />
            </template>
          </AppCard>
        </AppCardGrid>
      </div>
    </div>

    <RequestDeleteDialog
      :request="pendingDelete"
      :loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="dismissDelete"
    />
  </PageLayout>
</template>
