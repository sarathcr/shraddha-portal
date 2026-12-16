<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  AppButton,
  AppCard,
  AppCardGrid,
  AppDialog,
  AppToast,
  BaseTable,
  ConfirmDialog,
  DialogFooter,
  EmptyState,
  HistoryDrawer,
  PageLayout,
} from '@/shared/components'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { useHistory } from '@/shared/composables/useHistory'
import FundGroupForm from '../components/FundGroupForm.vue'
import FundGroupActions from '../components/FundGroupActions.vue'
import ListingActions from '../components/ListingActions.vue'
import ListingSearch from '../components/ListingSearch.vue'
import { useFundGroups } from '../composables/useFundGroups'
import { useListingQuery } from '../composables/useListingQuery'
import { fundGroupCardMapper } from '../utils/fundGroupCardMapper'
import type { FundGroupDto, FundGroupFormPayload } from '../types/fundGroup.types'

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'members', label: 'Members' },
  { key: 'coordinator', label: 'Coordinator' },
]

const router = useRouter()
const { canCreate } = useModulePermissions(MODULE_IDS.FundGroups)
const { view, search, setView, setSearch } = useListingQuery()
const {
  groups,
  memberOptionsFor,
  loading,
  error,
  fetchGroups,
  coordinatorName,
  saveGroup,
  deleteGroup,
} = useFundGroups(search)

const formVisible = ref(false)
const savingGroup = ref(false)
const editingGroup = ref<FundGroupDto | null>(null)
const formRef = ref<InstanceType<typeof FundGroupForm> | null>(null)
const groupToDelete = ref<FundGroupDto | null>(null)
const deleteVisible = computed({
  get: () => groupToDelete.value !== null,
  set: (visible: boolean) => {
    if (!visible) groupToDelete.value = null
  },
})

const rows = computed(() =>
  groups.value.map((group) => ({
    id: group.id,
    name: group.name,
    description: group.description || '—',
    members: group.selectedUsers.length,
    coordinator: coordinatorName(group.coordinatorId),
    group,
  })),
)

const openCreate = (): void => {
  editingGroup.value = null
  formVisible.value = true
}

const openEdit = (group: FundGroupDto): void => {
  editingGroup.value = { ...group }
  formVisible.value = true
}

const openDetail = async (group: FundGroupDto): Promise<void> => {
  await router.push({
    path: `/admin/finance/fund-groups/${group.id}`,
    query: { view: view.value, ...(search.value ? { search: search.value } : {}) },
  })
}

const history = useHistory()
const openHistory = (group: FundGroupDto): Promise<void> =>
  history.loadHistory('fundGroup', group.id, {
    kind: 'fundGroup',
    name: group.name,
    description: group.description,
  })

const onSubmit = async (payload: FundGroupFormPayload): Promise<void> => {
  if (savingGroup.value) return
  savingGroup.value = true
  try {
    const result = await saveGroup(payload)
    if (result.ok) formVisible.value = false
    else formRef.value?.setFieldErrors(result.fieldErrors)
  } finally {
    savingGroup.value = false
  }
}

const onDeleteConfirm = async (): Promise<void> => {
  if (groupToDelete.value) await deleteGroup(groupToDelete.value.id)
  groupToDelete.value = null
}

onMounted(fetchGroups)
watch(search, fetchGroups)
</script>

<template>
  <PageLayout title="Fund Groups">
    <AppToast />
    <div
      class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <ListingActions :view="view" @update:view="setView">
        <template #search>
          <ListingSearch
            :search="search"
            inputId="fund-group-search"
            placeholder="Search fund groups"
            @update:search="setSearch"
          />
        </template>
        <AppButton
          v-if="canCreate"
          label="Create Fund Group"
          icon="pi pi-plus"
          variant="primary"
          data-testid="create-fund-group"
          @click="openCreate"
        />
      </ListingActions>

      <ListErrorState
        v-if="error"
        :message="error"
        test-id="fund-groups-error"
        @retry="fetchGroups"
      />

      <EmptyState
        v-else-if="!loading && groups.length === 0 && search"
        title="No matching fund groups"
        icon="pi pi-search"
        actionLabel="Clear search"
        actionIcon="pi pi-times"
        :showAction="true"
        data-testid="no-matching-fund-groups"
        @action="setSearch('')"
      />

      <EmptyState
        v-else-if="!loading && groups.length === 0"
        title="No Fund Groups Found"
        icon="pi pi-users"
        actionLabel="Create Fund Group"
        :showAction="canCreate"
        @action="openCreate"
      />

      <BaseTable
        v-else-if="view === 'table'"
        :columns="COLUMNS"
        :rows="rows"
        :loading="loading"
        :lazy="false"
        :rowClickable="true"
        data-testid="fund-groups-table"
        @row-click="(row) => openDetail(row.group)"
      >
        <template #actions="{ row }">
          <FundGroupActions
            :name="row.name"
            @view="openDetail(row.group)"
            @edit="openEdit(row.group)"
            @delete="groupToDelete = row.group"
            @history="openHistory(row.group)"
          />
        </template>
      </BaseTable>

      <div v-else class="p-4 sm:p-6" data-testid="fund-groups-cards">
        <AppCardGrid :loading="loading">
          <AppCard
            v-for="group in groups"
            :key="group.id"
            v-bind="fundGroupCardMapper(group, coordinatorName)"
            clickable
            :testIdPrefix="`fund-group-${group.id}`"
            @click="openDetail(group)"
          >
            <template #actions>
              <FundGroupActions
                :name="group.name"
                @view="openDetail(group)"
                @edit="openEdit(group)"
                @delete="groupToDelete = group"
                @history="openHistory(group)"
              />
            </template>
          </AppCard>
        </AppCardGrid>
      </div>
    </div>

    <AppDialog
      v-model:visible="formVisible"
      :header="editingGroup ? 'Edit Fund Group' : 'Create Fund Group'"
      :style="{ width: '42rem' }"
      modal
    >
      <FundGroupForm
        ref="formRef"
        :users="memberOptionsFor(editingGroup?.id)"
        :initialData="editingGroup"
        @submit="onSubmit"
        @cancel="formVisible = false"
      />
      <template #footer>
        <DialogFooter
          :saveLoading="savingGroup"
          @cancel="formVisible = false"
          @submit="formRef?.onSubmit()"
        />
      </template>
    </AppDialog>

    <ConfirmDialog
      v-model:visible="deleteVisible"
      :message="`Are you sure you want to delete the fund group '${groupToDelete?.name ?? ''}'?`"
      confirmLabel="Delete"
      @confirm="onDeleteConfirm"
    />
    <HistoryDrawer
      v-model:visible="history.historyDrawerVisible.value"
      :historyData="history.historyData.value"
      :loading="history.loading.value"
      :error="history.error.value"
      :title="history.historySubject.value?.name ?? 'Fund Group History'"
      :subject="history.historySubject.value"
    />
  </PageLayout>
</template>
