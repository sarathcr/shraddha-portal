<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AppBadge,
  AppCard,
  AppCardGrid,
  BadgeOverflowList,
  BaseTable,
  EmptyState,
} from '@/shared/components'
import type { ViewMode } from '@/shared/components/ViewModeToggle.vue'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'
import { useMonthlyContributions } from '../composables/useMonthlyContributions'
import ListingActions from './ListingActions.vue'
import { monthCardMapper } from '../utils/monthCardMapper'
import { collectionStatusBadge, formatAmount, formatMonth } from '../utils/collectionDisplay'
import type {
  FundCollectionCommitteeDto,
  FundGroupRef,
  MonthlyContributionSummaryDto,
} from '../types/fundCollection.types'

const props = defineProps<{ committee: FundCollectionCommitteeDto; view: ViewMode }>()

const emit = defineEmits<{ (e: 'update:view', view: ViewMode): void }>()

const COLUMNS = [
  { key: 'monthLabel', label: 'Month' },
  { key: 'collectedAmount', label: 'Collected' },
  { key: 'pendingGroups', label: 'Pending Groups' },
  { key: 'status', label: 'Status' },
]

const router = useRouter()
const route = useRoute()
const { months, loading, error, fetch } = useMonthlyContributions(
  computed(() => props.committee.id),
)

const rows = computed(() =>
  months.value.map((month) => ({
    ...month,
    id: month.month,
    monthLabel: formatMonth(month.month),
  })),
)

const pendingItems = (groups: FundGroupRef[]) =>
  groups.map((group) => ({ key: group.id, label: group.name, tone: 'warning' as const }))

const openMonth = async (month: Pick<MonthlyContributionSummaryDto, 'month'>): Promise<void> => {
  await router.push({
    path: `/admin/finance/fund-collection/monthly/${month.month}`,
    // The voluntary search only rides along, so Back restores it
    query: {
      committeeId: props.committee.id,
      view: props.view,
      ...(typeof route.query.search === 'string' ? { search: route.query.search } : {}),
    },
  })
}
</script>

<template>
  <ListingActions :view="view" @update:view="(next) => emit('update:view', next)" />

  <ListErrorState v-if="error" :message="error" test-id="monthly-error" @retry="fetch" />

  <EmptyState
    v-else-if="!loading && months.length === 0"
    title="No months to show yet"
    icon="pi pi-calendar"
  />

  <BaseTable
    v-else-if="view === 'table'"
    :columns="COLUMNS"
    :rows="rows"
    :loading="loading"
    :lazy="false"
    :rowClickable="true"
    data-testid="monthly-table"
    @row-click="(row) => openMonth(row as MonthlyContributionSummaryDto)"
  >
    <template #body-collectedAmount="{ row }">{{ formatAmount(row.collectedAmount) }}</template>
    <template #body-pendingGroups="{ row }">
      <span v-if="row.pendingGroups === null">—</span>
      <span v-else-if="!row.pendingGroups.length" class="text-role-caption text-neutral-text-muted"
        >None</span
      >
      <BadgeOverflowList
        v-else
        :items="pendingItems(row.pendingGroups)"
        :popoverId="`pending-groups-${row.month}`"
        noun="pending groups"
        :listLabel="`Pending groups in ${row.monthLabel}`"
        :chipTestId="`pending-more-${row.month}`"
      />
    </template>
    <template #body-status="{ row }">
      <AppBadge
        :value="collectionStatusBadge(row.status).label"
        :tone="collectionStatusBadge(row.status).tone"
        size="sm"
      />
    </template>
  </BaseTable>

  <div v-else class="p-4 sm:p-6" data-testid="monthly-cards">
    <AppCardGrid :loading="loading">
      <AppCard
        v-for="month in months"
        :key="month.month"
        v-bind="monthCardMapper(month)"
        clickable
        :testIdPrefix="`month-${month.month}`"
        @click="openMonth(month)"
      />
    </AppCardGrid>
  </div>
</template>
