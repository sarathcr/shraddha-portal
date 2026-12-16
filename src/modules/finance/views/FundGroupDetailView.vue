<script setup lang="ts">
import { computed } from 'vue'
import {
  AppAlert,
  AppButton,
  AppSkeleton,
  AppToast,
  ConfirmDialog,
  HistoryDrawer,
  PageLayout,
} from '@/shared/components'
import FundGroupSummaryCard from '../components/FundGroupSummaryCard.vue'
import FundGroupMembersCard from '../components/FundGroupMembersCard.vue'
import FundGroupMemberDialog from '../components/FundGroupMemberDialog.vue'
import { useFundGroupDetail } from '../composables/useFundGroupDetail'

const {
  group,
  loading,
  error,
  notFound,
  canManageMembers,
  canRemoveMembers,
  history,
  openHistory,
  load,
  goBack,
  members,
} = useFundGroupDetail()
const { dialogMode, form, formError, saving, availableUsers, removeTarget } = members

const removeVisible = computed({
  get: () => removeTarget.value !== null,
  set: (visible: boolean) => {
    if (!visible) removeTarget.value = null
  },
})

const editingName = computed(
  () => group.value?.members.find((member) => member.id === form.value.userId)?.name ?? '',
)
</script>

<template>
  <PageLayout
    :title="group?.name ?? 'Fund Group'"
    subtitle="View members, collections and history."
    backLabel="Back to Fund Groups"
    @back="goBack"
  >
    <AppToast />
    <div v-if="loading && !group" class="flex flex-col gap-shr-md" data-testid="fund-group-loading">
      <AppSkeleton height="8rem" />
      <AppSkeleton height="16rem" />
    </div>

    <div
      v-else-if="notFound"
      class="flex flex-col items-start gap-shr-md rounded-shr-12 border border-neutral-divider bg-neutral-surface p-shr-lg"
      data-testid="fund-group-not-found"
    >
      <p class="font-poppins text-role-body text-neutral-text">Fund group not found</p>
      <AppButton label="Back" icon="pi pi-arrow-left" variant="secondary" @click="goBack" />
    </div>

    <AppAlert v-else-if="error" tone="error" :message="error" data-testid="fund-group-error">
      <template #actions>
        <AppButton
          label="Retry"
          icon="pi pi-refresh"
          variant="secondary"
          size="small"
          @click="load"
        />
      </template>
    </AppAlert>

    <div v-else-if="group" class="flex flex-col gap-shr-lg">
      <FundGroupSummaryCard :group="group" />
      <FundGroupMembersCard
        :members="group.members"
        :coordinatorId="group.coordinatorId"
        :readonly="!canManageMembers"
        :canUpdate="canManageMembers"
        :canDelete="canRemoveMembers"
        @add="members.open('add')"
        @edit="(member) => members.open('edit', member)"
        @delete="members.askRemove"
        @history="openHistory"
      />
    </div>

    <FundGroupMemberDialog
      v-model:form="form"
      :mode="dialogMode"
      :memberName="editingName"
      :userOptions="availableUsers"
      :error="formError"
      :saving="saving"
      @close="members.close"
      @save="members.submit"
    />

    <ConfirmDialog
      v-model:visible="removeVisible"
      title="Remove member"
      :message="`Remove ${removeTarget?.name ?? 'this member'} from ${group?.name ?? 'the fund group'}?`"
      confirmLabel="Remove"
      confirmVariant="danger"
      @confirm="members.confirmRemove"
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
