<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import type { Committee } from '@/modules/committee/types/committee.types'
import {
  AppAlert,
  AppButton,
  AppConfirmPopup,
  AppDialog,
  AppToast,
  CommitteeCardSkelton,
  ConfirmDialog,
  DialogFooter,
  HistoryDrawer,
  NoData,
  PageLayout,
  TableSearch,
} from '@/shared/components'
import { computed, onMounted, ref, watch } from 'vue'
import CommitteeForm from '../components/CommitteeForm.vue'
import CommitteeAccordionItem from '../components/CommitteeAccordionItem.vue'
import { filterCommittees } from '../utils/committeeList'
import { useCommittee } from '../composables/useCommitte'
import { useCommitteeEligibility } from '../composables/useCommitteeEligibility'
import { useRouter } from 'vue-router'
import { useHistory } from '@/shared/composables/useHistory'
import type { HistorySubject } from '@/shared/types/history.types'
import { formatDate, parseDDMMYYYY } from '@/shared/utils/dateUtils'

import { useModulePermissions } from '@/shared/composables/useModulePermissions'

const MODULE_ID = MODULE_IDS.Committee

const { canCreate, canUpdate, canDelete, canRead } = useModulePermissions(MODULE_ID)
const canViewHistory = computed(() => canCreate.value || canUpdate.value || canDelete.value)
const { isEligible, eligibilityMessages } = useCommitteeEligibility(canCreate)

const { isLoading, committee, fetchInitialData, loadCommittees, handleDelete } = useCommittee()

const router = useRouter()

const userFormDialogVisible = ref(false)
const committeeToDelete = ref<Committee | null>(null)
const deleteDialogVisible = ref(false)

const formMode = ref<'create' | 'edit'>('create')
const coreMemberOptions = ref<{ label: string; value: string }[]>([])
const executiveMemberOptions = ref<{ label: string; value: string }[]>([])
const selectedCommittee = ref<Committee | null>(null)
const {
  historyDrawerVisible,
  historyData,
  loading: historyLoading,
  error: historyError,
  historySubject,
  loadHistory,
} = useHistory()
const CommitteeFormRef = ref<InstanceType<typeof CommitteeForm> | null>(null)

const openCreateDialog = (): void => {
  formMode.value = 'create'
  selectedCommittee.value = null
  userFormDialogVisible.value = true
}

const handleEditCommittee = (row: Committee): void => {
  formMode.value = 'edit'
  selectedCommittee.value = JSON.parse(JSON.stringify(row))
  userFormDialogVisible.value = true
}

const handleCommitteeFormSubmit = async (): Promise<void> => {
  userFormDialogVisible.value = false
  await fetchInitialData(searchTerm.value)
}

const handleCommitteeFormCancel = (): void => {
  userFormDialogVisible.value = false
}

const otherPeriods = computed(() =>
  committee.value
    .filter((c) => c.id !== selectedCommittee.value?.id && c.startDate && c.endDate)
    .map((c) => ({ startDate: parseDDMMYYYY(c.startDate)!, endDate: parseDDMMYYYY(c.endDate)! })),
)
const hasOtherActive = computed(() =>
  committee.value.some((c) => c.isActive && c.id !== selectedCommittee.value?.id),
)

const handleViewCommittee = async (row: { id: string }): Promise<void> => {
  await router.push(`/admin/committe/${row.id}`)
}

const handleDeleteConfirmation = (row: Committee): void => {
  committeeToDelete.value = row
  deleteDialogVisible.value = true
}

const onPerformDelete = async (): Promise<void> => {
  if (committeeToDelete.value) {
    await handleDelete(committeeToDelete.value.id)
    if (searchTerm.value.trim()) await loadCommittees(searchTerm.value)
    deleteDialogVisible.value = false
    committeeToDelete.value = null
  }
}

const formatPeriodDate = (value?: string | null): string =>
  value ? formatDate(parseDDMMYYYY(value)) : '—'

const pluralize = (count: number, noun: string): string =>
  `${count} ${noun} member${count === 1 ? '' : 's'}`

const buildCommitteeSubject = (row: Committee): HistorySubject => ({
  kind: 'committee',
  name: row.year,
  meta: [
    row.startDate || row.endDate
      ? `${formatPeriodDate(row.startDate)} – ${formatPeriodDate(row.endDate)}`
      : 'Period not set',
    pluralize(row.coreMembers?.length ?? 0, 'core'),
    pluralize(row.executiveMembers?.length ?? 0, 'executive'),
  ],
  status: row.isActive,
})

const showHistoryDrawer = async (row: Committee): Promise<void> => {
  await loadHistory('committee', row.id, buildCommitteeSubject(row))
}

const searchQuery = ref('')
const searchTerm = ref('')
const applySearch = async (): Promise<void> => {
  searchTerm.value = searchQuery.value
  await loadCommittees(searchTerm.value)
}
watch(searchQuery, (value) => {
  if (!value.trim() && searchTerm.value) void applySearch()
})
const expandedIds = ref<string[]>([])
const visibleCommittees = computed(() => filterCommittees(committee.value, searchTerm.value))

const toggleExpanded = (id: string): void => {
  expandedIds.value = expandedIds.value.includes(id)
    ? expandedIds.value.filter((x) => x !== id)
    : [...expandedIds.value, id]
}

onMounted(async () => {
  await fetchInitialData()
  const active = committee.value.find((c) => c.isActive)
  if (active && !expandedIds.value.includes(active.id)) expandedIds.value.push(active.id)
})
</script>

<template>
  <PageLayout title="Committee">
    <div class="w-full min-w-0">
      <AppConfirmPopup class="mx-4" />
      <AppToast />
      <AppDialog
        class="m-4"
        v-model:visible="userFormDialogVisible"
        :header="formMode === 'create' ? 'Create Committee' : 'Edit Committee'"
        :style="{ width: 'min(50rem, calc(100vw - 2rem))' }"
        :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
        :pt="{
          footer: { class: 'border-t border-neutral-divider !pt-shr-lg' },
        }"
        modal
        @hide="handleCommitteeFormCancel"
      >
        <CommitteeForm
          ref="CommitteeFormRef"
          :coremembers="coreMemberOptions"
          :executivemembers="executiveMemberOptions"
          @cancel="handleCommitteeFormCancel"
          @submit="handleCommitteeFormSubmit"
          :committee="selectedCommittee"
          :has-active-committee="hasOtherActive"
          :other-periods="otherPeriods"
        />
        <template #footer>
          <DialogFooter
            :save-label="formMode === 'create' ? 'Create' : 'Save Changes'"
            @cancel="handleCommitteeFormCancel"
            :save-loading="(CommitteeFormRef as any)?.isSubmitting"
            @submit="(CommitteeFormRef as any)?.onSubmit?.()"
        /></template>
      </AppDialog>
      <ConfirmDialog
        v-model:visible="deleteDialogVisible"
        message="Are you sure you want to delete this committee?"
        @confirm="onPerformDelete"
      />
      <section
        class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
      >
        <header
          class="flex min-h-[72px] flex-wrap items-center justify-between gap-shr-md border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
        >
          <TableSearch
            v-model="searchQuery"
            input-id="committee-search"
            placeholder="Search by year or name"
            @search="applySearch"
          />
          <AppButton
            v-if="canCreate"
            label="New Committee"
            icon="pi pi-plus"
            :disabled="!isEligible"
            @click="openCreateDialog"
          />
          <template v-if="canCreate">
            <AppAlert
              v-for="message in eligibilityMessages"
              :key="message"
              tone="info"
              :message="message"
              class="w-full"
              data-testid="committee-eligibility-note"
            />
          </template>
        </header>
        <div v-if="isLoading" class="p-4 space-y-3" role="status" aria-live="polite">
          <span class="sr-only">Loading committees…</span>
          <CommitteeCardSkelton v-for="i in 3" :key="i" />
        </div>
        <div
          v-else-if="visibleCommittees.length"
          class="divide-y divide-neutral-divider"
          aria-label="Committees"
        >
          <CommitteeAccordionItem
            v-for="item in visibleCommittees"
            :key="item.id"
            :committee="item"
            :expanded="expandedIds.includes(item.id)"
            :canUpdate="canUpdate"
            :canDelete="canDelete"
            :canView="canRead"
            :canViewHistory="canViewHistory"
            @toggle="toggleExpanded"
            @edit="handleEditCommittee"
            @delete="handleDeleteConfirmation"
            @view="handleViewCommittee"
            @history="showHistoryDrawer"
          />
        </div>
        <NoData
          v-else-if="searchTerm.trim()"
          variant="no-results"
          title="No matching committees found"
        />
        <NoData v-else icon="pi pi-users" title="No committees found" />
      </section>
      <HistoryDrawer
        v-model:visible="historyDrawerVisible"
        title="Committee History"
        :historyData="historyData"
        :loading="historyLoading"
        :error="historyError"
        :subject="historySubject"
      />
    </div>
  </PageLayout>
</template>
