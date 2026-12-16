<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import {
  AppBadge,
  AppButton,
  AppCard,
  AppCardGrid,
  BaseTable,
  ConfirmDialog,
  EmptyState,
  HistoryDrawer,
  TruncatedText,
} from '@/shared/components'
import type { ViewMode } from '@/shared/components/ViewModeToggle.vue'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'
import { useHistory } from '@/shared/composables/useHistory'
import { formatDate } from '@/shared/utils/dateUtils'
import ListingActions from './ListingActions.vue'
import ListingSearch from './ListingSearch.vue'
import VoluntaryActions from './VoluntaryActions.vue'
import VoluntaryContributionDialog from './VoluntaryContributionDialog.vue'
import type { VoluntaryContributionFormValues } from './VoluntaryContributionForm.vue'
import { useVoluntaryContributions } from '../composables/useVoluntaryContributions'
import { voluntaryCardMapper } from '../utils/voluntaryCardMapper'
import { collectionStatusBadge, formatCurrency } from '../utils/collectionDisplay'
import type {
  FundCollectionCommitteeDto,
  VoluntaryContributionDto as Voluntary,
} from '../types/fundCollection.types'

const props = defineProps<{
  committee: FundCollectionCommitteeDto
  view: ViewMode
  /** Each flag combines the Active committee and the Finance permission */
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  /** Trimmed search term from the URL; empty for none */
  search: string
}>()

const emit = defineEmits<{
  (e: 'conflict'): void
  (e: 'update:view', view: ViewMode): void
  (e: 'update:search', search: string): void
}>()

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'createdOn', label: 'Created On' },
  { key: 'collectedAmount', label: 'Collected' },
  { key: 'status', label: 'Status' },
]

const router = useRouter()
const dialogVisible = ref(false)
const savingContribution = ref(false)
const editing = ref<Voluntary | null>(null)
const dialogRef = ref<InstanceType<typeof VoluntaryContributionDialog> | null>(null)
const toDelete = ref<Voluntary | null>(null)
const deleteVisible = computed({
  get: () => toDelete.value !== null,
  set: (visible: boolean) => {
    if (!visible) toDelete.value = null
  },
})

const { items, loading, error, fetch, save, remove } = useVoluntaryContributions(
  computed(() => props.committee.id),
  () => {
    dialogVisible.value = false
    emit('conflict')
  },
  toRef(props, 'search'),
)
const history = useHistory()

const openForm = (item: Voluntary | null): void => {
  editing.value = item
  dialogVisible.value = true
}

const openDetail = async (item: Pick<Voluntary, 'id'>): Promise<void> => {
  await router.push({
    path: `/admin/finance/fund-collection/voluntary/${item.id}`,
    query: {
      committeeId: props.committee.id,
      view: props.view,
      ...(props.search ? { search: props.search } : {}),
    },
  })
}

const openHistory = (item: Voluntary): Promise<void> =>
  history.loadHistory('voluntaryContribution', item.id, {
    kind: 'voluntaryContribution',
    name: item.name,
    description: item.description,
  })

const onSubmit = async (values: VoluntaryContributionFormValues): Promise<void> => {
  if (savingContribution.value) return
  savingContribution.value = true
  try {
    const result = await save(values.name, values.description, editing.value?.id)
    if (result.ok) dialogVisible.value = false
    else dialogRef.value?.setFieldErrors(result.fieldErrors)
  } finally {
    savingContribution.value = false
  }
}

const onDeleteConfirm = async (): Promise<void> => {
  if (toDelete.value) await remove(toDelete.value.id)
  toDelete.value = null
}
</script>

<template>
  <ListingActions :view="view" @update:view="(next) => emit('update:view', next)">
    <template #search>
      <ListingSearch
        :search="search"
        inputId="voluntary-search"
        placeholder="Search voluntary contributions"
        @update:search="(value) => emit('update:search', value)"
      />
    </template>
    <AppButton
      v-if="canCreate"
      label="Add Voluntary Contribution"
      icon="pi pi-plus"
      variant="primary"
      data-testid="create-voluntary"
      @click="openForm(null)"
    />
  </ListingActions>

  <ListErrorState v-if="error" :message="error" test-id="voluntary-error" @retry="fetch" />

  <EmptyState
    v-else-if="!loading && items.length === 0 && search"
    title="No matching voluntary contributions"
    icon="pi pi-search"
    actionLabel="Clear search"
    actionIcon="pi pi-times"
    :showAction="true"
    data-testid="no-matching-voluntary"
    @action="emit('update:search', '')"
  />

  <EmptyState
    v-else-if="!loading && items.length === 0"
    title="No Voluntary Contributions"
    icon="pi pi-wallet"
    actionLabel="Add Voluntary Contribution"
    :showAction="canCreate"
    @action="openForm(null)"
  />

  <BaseTable
    v-else-if="view === 'table'"
    :columns="COLUMNS"
    :rows="items"
    :loading="loading"
    :lazy="false"
    :rowClickable="true"
    data-testid="voluntary-table"
    @row-click="(row) => openDetail(row as Voluntary)"
  >
    <template #body-description="{ row }"
      ><TruncatedText :text="row.description || '—'"
    /></template>
    <template #body-createdOn="{ row }">{{ formatDate(row.createdOn) }}</template>
    <template #body-collectedAmount="{ row }">{{ formatCurrency(row.collectedAmount) }}</template>
    <template #body-status="{ row }">
      <AppBadge
        :value="collectionStatusBadge(row.status).label"
        :tone="collectionStatusBadge(row.status).tone"
        size="sm"
      />
    </template>
    <template #actions="{ row }">
      <VoluntaryActions
        :name="row.name"
        :canEdit="canEdit"
        :canDelete="canDelete"
        @view="openDetail(row as Voluntary)"
        @edit="openForm(row as Voluntary)"
        @delete="toDelete = row as Voluntary"
        @history="openHistory(row as Voluntary)"
      />
    </template>
  </BaseTable>

  <div v-else class="p-4 sm:p-6" data-testid="voluntary-cards">
    <AppCardGrid :loading="loading">
      <AppCard
        v-for="item in items"
        :key="item.id"
        v-bind="voluntaryCardMapper(item)"
        clickable
        :testIdPrefix="`voluntary-${item.id}`"
        @click="openDetail(item)"
      >
        <template #actions>
          <VoluntaryActions
            :name="item.name"
            :canEdit="canEdit"
            :canDelete="canDelete"
            @view="openDetail(item)"
            @edit="openForm(item)"
            @delete="toDelete = item"
            @history="openHistory(item)"
          />
        </template>
      </AppCard>
    </AppCardGrid>
  </div>

  <VoluntaryContributionDialog
    ref="dialogRef"
    v-model:visible="dialogVisible"
    :contribution="editing"
    :saving="savingContribution"
    @submit="onSubmit"
  />

  <ConfirmDialog
    v-model:visible="deleteVisible"
    :message="`Are you sure you want to delete the voluntary contribution '${toDelete?.name ?? ''}'?`"
    confirmLabel="Delete"
    @confirm="onDeleteConfirm"
  />

  <HistoryDrawer
    v-model:visible="history.historyDrawerVisible.value"
    :historyData="history.historyData.value"
    :loading="history.loading.value"
    :error="history.error.value"
    :title="history.historySubject.value?.name ?? 'Voluntary Contribution History'"
    :subject="history.historySubject.value"
  />
</template>
