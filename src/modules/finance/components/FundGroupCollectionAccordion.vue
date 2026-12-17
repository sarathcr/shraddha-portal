<script setup lang="ts">
import { computed, ref } from 'vue'
import { AccordionRow, ActionMenu, AppBadge, BaseTable } from '@/shared/components'
import type { MenuItem } from '@/shared/components/AppMenu.vue'
import { formatDate } from '@/shared/utils/dateUtils'
import {
  formatAmount,
  formatRupees,
  memberStatusBadge,
  transferStatusBadge,
} from '../utils/collectionDisplay'
import { memberActionLabel, memberActions, type MemberAction } from '../utils/memberActions'
import FundGroupCollectionHeader from './FundGroupCollectionHeader.vue'
import FundGroupTransferStatus from './FundGroupTransferStatus.vue'
import GroupTransferBar from './GroupTransferBar.vue'
import type { FundGroupCollectionDto, MemberContributionDto } from '../types/fundCollection.types'

/**
 * One collapsible row per fund group, headed by `FundGroupCollectionHeader`, then the transfer
 * bar and the member table with its actions. Monthly and voluntary details use the same accordion.
 */
const props = withDefaults(
  defineProps<{
    groups: FundGroupCollectionDto[]
    /** Shows Due Amount; voluntary contributions have none */
    showDue?: boolean
    /** Add Amount, Edit Amount, Mark as Paid and Mark as Not Paid */
    canEdit?: boolean
    /** Delete Amount and Remove Mark */
    canDelete?: boolean
    /** Shows Transfer to Treasurer; the group's `canTransfer` decides whether it is enabled */
    allowTransfer?: boolean
  }>(),
  { showDue: true, canEdit: false, canDelete: false, allowTransfer: false },
)

type MemberEvent = (
  e: MemberAction,
  group: FundGroupCollectionDto,
  member: MemberContributionDto,
) => void

const emit = defineEmits<{
  (e: 'add', group: FundGroupCollectionDto, member: MemberContributionDto): void
  (e: 'edit', group: FundGroupCollectionDto, member: MemberContributionDto): void
  (e: 'delete', group: FundGroupCollectionDto, member: MemberContributionDto): void
  (e: 'mark-paid', group: FundGroupCollectionDto, member: MemberContributionDto): void
  (e: 'mark-not-paid', group: FundGroupCollectionDto, member: MemberContributionDto): void
  (e: 'remove-mark', group: FundGroupCollectionDto, member: MemberContributionDto): void
  (e: 'transfer', group: FundGroupCollectionDto): void
}>()

/** e.g. `Annual Fund, collected ₹1,000.00, 2 of 3 paid, Not transferred` */
const headerLabel = (group: FundGroupCollectionDto): string =>
  [
    group.fundGroupName,
    `collected ${formatRupees(group.collectedAmount)}`,
    `${group.paidCount} of ${group.memberCount} paid`,
    transferStatusBadge(group.transferStatus).label,
  ].join(', ')

const columns = computed(() => [
  { key: 'memberName', label: 'Member' },
  ...(props.showDue ? [{ key: 'dueAmount', label: 'Due Amount' }] : []),
  { key: 'paidAmount', label: 'Paid Amount' },
  { key: 'paidOn', label: 'Paid On' },
  { key: 'status', label: 'Status' },
])
/** No Action column once the group's transfer is awaiting approval or transferred */
const hasActions = (group: FundGroupCollectionDto): boolean =>
  (props.canEdit || props.canDelete) && group.transferStatus === 'not-transferred'

/** Only one group is open at a time: opening another closes it, toggling it again closes it */
const expanded = ref<string | null>(null)
const toggle = (id: string): void => {
  expanded.value = expanded.value === id ? null : id
}

const menuItems = (group: FundGroupCollectionDto, member: MemberContributionDto): MenuItem[] =>
  memberActions(group, member, props).map((action) => ({
    key: `${action}-${group.fundGroupId}-${member.memberId}`,
    ...memberActionLabel(action),
    command: () => (emit as unknown as MemberEvent)(action, group, member),
  }))

/** Comment, who marked it and when, for the info icon next to a marked status */
const markNote = (member: MemberContributionDto): string =>
  `${member.markedPaidComment ?? ''}\nMarked by ${member.markedPaidBy ?? '—'} on ${formatDate(member.markedPaidOn)}`

const rowsFor = (group: FundGroupCollectionDto) =>
  group.members.map((member) => ({ ...member, id: member.memberId, member }))
</script>

<template>
  <div
    class="overflow-hidden rounded-shr-12 border border-neutral-divider divide-y divide-neutral-divider"
    data-testid="fund-group-accordion"
  >
    <AccordionRow
      v-for="group in groups"
      :key="group.fundGroupId"
      :expanded="expanded === group.fundGroupId"
      :panelId="`fund-group-${group.fundGroupId}-panel`"
      :toggleLabel="headerLabel(group)"
      :panelLabel="`${group.fundGroupName} collection`"
      :data-testid="`accordion-${group.fundGroupId}`"
      @toggle="toggle(group.fundGroupId)"
    >
      <template #header>
        <FundGroupCollectionHeader :group="group" />
      </template>
      <!-- Outside the toggle button, so the View request link is not nested in it -->
      <template #actions>
        <FundGroupTransferStatus
          :group="group"
          :expanded="expanded === group.fundGroupId"
          @toggle="toggle(group.fundGroupId)"
        />
      </template>

      <GroupTransferBar
        :group="group"
        :allowTransfer="allowTransfer"
        class="mb-shr-md"
        @transfer="emit('transfer', group)"
      />

      <BaseTable :columns="columns" :rows="rowsFor(group)" :lazy="false">
        <template #body-dueAmount="{ row }">{{ formatAmount(row.dueAmount) }}</template>
        <template #body-paidAmount="{ row }">{{ formatAmount(row.paidAmount) }}</template>
        <template #body-paidOn="{ row }">{{ row.paidOn ? formatDate(row.paidOn) : '—' }}</template>
        <template #body-status="{ row }">
          <span class="inline-flex items-center gap-shr-xs">
            <AppBadge
              :value="memberStatusBadge(row.status).label"
              :tone="memberStatusBadge(row.status).tone"
              size="sm"
            />
            <i
              v-if="row.status === 'marked-paid' || row.status === 'marked-not-paid'"
              v-tooltip.top="{
                value: markNote(row.member),
                pt: { text: { class: 'whitespace-pre-line' } },
              }"
              class="pi pi-info-circle cursor-help text-brand-primary"
              tabindex="0"
              role="img"
              :aria-label="`${row.status === 'marked-paid' ? 'Marked as paid' : 'Marked as not paid'}: ${markNote(row.member).replace('\n', '. ')}`"
              :data-testid="`mark-note-${row.memberId}`"
            ></i>
          </span>
        </template>
        <template v-if="hasActions(group)" #actions="{ row }">
          <div class="flex justify-end">
            <ActionMenu
              :items="menuItems(group, row.member)"
              :title="`Amount actions for ${row.memberName}`"
            />
          </div>
        </template>
      </BaseTable>
    </AccordionRow>
  </div>
</template>
