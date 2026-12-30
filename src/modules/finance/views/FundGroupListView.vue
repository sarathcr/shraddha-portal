<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppCardGrid,
  AppDialog,
  AppToast,
  BaseTable,
  ConfirmDialog,
  DialogFooter,
  HistoryDrawer,
  NoData,
  PageLayout,
} from '@/shared/components'
import ListErrorState from '@/modules/request-management/components/ListErrorState.vue'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { useHasList } from '@/shared/composables/useHasList'
import { useHistory } from '@/shared/composables/useHistory'
import FundGroupForm from '../components/FundGroupForm.vue'
import FundGroupActions from '../components/FundGroupActions.vue'
import ListingActions from '../components/ListingActions.vue'
import ListingSearch from '../components/ListingSearch.vue'
import { useFundGroups } from '../composables/useFundGroups'
import { useListingQuery } from '../composables/useListingQuery'
import { fundGroupCardMapper } from '../utils/fundGroupCardMapper'
import { NO_USERS_FOR_FUND_GROUP, hasNonSuperAdminUsers } from '../utils/fundGroupMembership'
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
  users,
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

/** Super Admins do not count: without any other user there is nobody to group */
const hasUsers = computed(() => hasNonSuperAdminUsers(users.value))
/** Shown only once the users have loaded, so it never flashes or masks a load error */
const showNoUsersNote = computed(
  () => canCreate.value && !hasUsers.value && !loading.value && !error.value,
)

/** Loaded without a search and nothing came back */
const hasNoGroups = computed(
  () => !loading.value && !error.value && !search.value && groups.value.length === 0,
)

const hasList = useHasList({
  isSettled: () => !loading.value && !error.value,
  isEmpty: () => groups.value.length === 0,
  isFiltered: () => Boolean(search.value),
})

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
      <ListingActions :view="view" :viewDisabled="!hasList" @update:view="setView">
        <template v-if="hasList" #search>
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
          :disabled="!hasUsers"
          data-testid="create-fund-group"
          @click="openCreate"
        />
        <template v-if="showNoUsersNote" #note>
          <AppAlert
            tone="info"
            :message="NO_USERS_FOR_FUND_GROUP"
            class="w-full"
            data-testid="no-users-note"
          />
        </template>
      </ListingActions>

      <ListErrorState
        v-if="error"
        :message="error"
        test-id="fund-groups-error"
        @retry="fetchGroups"
      />

      <NoData v-else-if="hasNoGroups" />

      <NoData
        v-else-if="!loading && groups.length === 0"
        variant="no-results"
        title="No matching fund groups"
        data-testid="no-matching-fund-groups"
      >
        <template #action>
          <AppButton
            label="Clear search"
            icon="pi pi-times"
            variant="secondary"
            @click="setSearch('')"
          />
        </template>
      </NoData>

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
