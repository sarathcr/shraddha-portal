<script setup lang="ts">
import { computed } from 'vue'
import { ActionMenu, AppBadge, AppButton, BaseTable } from '@/shared/components'
import type { MenuItem } from '@/shared/components/AppMenu.vue'
import { fundGroupMemberActions, type FundGroupMemberAction } from '../utils/fundGroupMemberActions'
import type { FundCollectionUser } from '../types/fundGroup.types'

const props = withDefaults(
  defineProps<{
    members: FundCollectionUser[]
    coordinatorId: string | null
    /** Hides Add Member */
    readonly?: boolean
    /** Edit in the row menu */
    canUpdate?: boolean
    /** Delete in the row menu */
    canDelete?: boolean
  }>(),
  { readonly: false, canUpdate: false, canDelete: false },
)

const emit = defineEmits<{
  (e: 'add'): void
  (e: 'edit', member: FundCollectionUser): void
  (e: 'delete', member: FundCollectionUser): void
  (e: 'history', member: FundCollectionUser): void
}>()

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Role' },
]

const rows = computed(() =>
  props.members.map((member) => ({
    ...member,
    isCoordinator: member.id === props.coordinatorId,
    member,
  })),
)

type ActionEmit = (e: FundGroupMemberAction, member: FundCollectionUser) => void

/** Edit, Delete (disabled with a reason for the coordinator and the only member) and History */
const menuItems = (member: FundCollectionUser): MenuItem[] =>
  fundGroupMemberActions(member, {
    coordinatorId: props.coordinatorId,
    memberCount: props.members.length,
    canUpdate: props.canUpdate,
    canDelete: props.canDelete,
  }).map((item) => ({
    key: `member-${item.action}-${member.id}`,
    label: item.label,
    icon: item.icon,
    disabled: item.disabled,
    ...(item.reason && { title: item.reason }),
    command: () => (emit as unknown as ActionEmit)(item.action, member),
  }))
</script>

<template>
  <section
    class="overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface font-poppins shadow-shr-subtle"
    data-testid="fund-group-members"
  >
    <header
      class="flex items-center justify-between gap-shr-md border-b border-neutral-divider p-4 sm:px-6"
    >
      <h2 class="text-role-card-title font-semibold text-neutral-text">
        Members ({{ members.length }})
      </h2>
      <AppButton
        v-if="!readonly"
        label="Add Member"
        icon="pi pi-plus"
        variant="primary"
        data-testid="add-member"
        @click="emit('add')"
      />
    </header>
    <BaseTable :columns="COLUMNS" :rows="rows" :lazy="false">
      <template #body-role="{ row }">
        <AppBadge
          v-if="row.isCoordinator"
          value="Coordinator"
          tone="brand"
          size="sm"
          data-testid="coordinator-mark"
        />
        <span v-else class="text-role-label text-neutral-text-secondary">Member</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end">
          <ActionMenu :items="menuItems(row.member)" :title="`Actions for ${row.name}`" />
        </div>
      </template>
    </BaseTable>
  </section>
</template>
