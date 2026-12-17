<script setup lang="ts">
import { computed } from 'vue'
import { ConfirmDialog } from '@/shared/components'
import FundGroupCollectionAccordion from './FundGroupCollectionAccordion.vue'
import MemberAmountDialog from './MemberAmountDialog.vue'
import MarkPaidDialog from './MarkPaidDialog.vue'
import TreasurerTransferDialog from './TreasurerTransferDialog.vue'
import type { useMemberAmounts } from '../composables/useMemberAmounts'
import type { useTreasurerTransfer } from '../composables/useTreasurerTransfer'
import type { FundGroupCollectionDto } from '../types/fundCollection.types'

/** Fund group accordions with member amount, mark and transfer actions; identical on monthly and voluntary details */
const props = withDefaults(
  defineProps<{
    groups: FundGroupCollectionDto[]
    showDue?: boolean
    canEdit: boolean
    canDelete: boolean
    amounts: ReturnType<typeof useMemberAmounts>
    transfers: ReturnType<typeof useTreasurerTransfer>
  }>(),
  { showDue: true },
)

const a = props.amounts
const t = props.transfers
const member = computed(() => a.target.value?.member ?? null)
const removingMark = computed(() => a.deleteTarget.value?.kind === 'mark')
const deleteVisible = computed({
  get: () => a.deleteTarget.value !== null,
  set: (visible: boolean) => {
    if (!visible) a.deleteTarget.value = null
  },
})
</script>

<template>
  <FundGroupCollectionAccordion
    :groups="groups"
    :showDue="showDue"
    :canEdit="canEdit"
    :canDelete="canDelete"
    :allowTransfer="canEdit"
    @transfer="t.open"
    @add="(group, m) => a.open('add', group, m)"
    @edit="(group, m) => a.open('edit', group, m)"
    @delete="(group, m) => a.askDelete('amount', group, m)"
    @mark-paid="(group, m) => a.openMark('paid', group, m)"
    @mark-not-paid="(group, m) => a.openMark('not-paid', group, m)"
    @remove-mark="(group, m) => a.askDelete('mark', group, m)"
  />

  <MarkPaidDialog
    :memberName="a.markTarget.value?.member.memberName ?? null"
    :variant="a.markVariant.value"
    :error="a.markError.value"
    :saving="a.markSaving.value"
    @close="a.closeMark"
    @save="a.confirmMark"
  />

  <MemberAmountDialog
    :mode="a.mode.value"
    :memberName="member?.memberName ?? ''"
    :defaultAmount="a.defaultAmount.value"
    :initialPaidOn="a.mode.value === 'edit' ? (member?.paidOn ?? null) : null"
    :error="a.error.value"
    :saving="a.saving.value"
    @close="a.close"
    @save="a.save"
  />

  <TreasurerTransferDialog
    :group="t.group.value"
    :fieldErrors="t.fieldErrors.value"
    :error="t.error.value"
    :saving="t.saving.value"
    @close="t.close"
    @submit="t.submit"
  />

  <ConfirmDialog
    v-model:visible="deleteVisible"
    :title="removingMark ? 'Remove mark' : 'Delete amount'"
    :message="`${removingMark ? 'Remove the mark' : 'Delete the amount recorded'} for ${a.deleteTarget.value?.member.memberName ?? 'this member'}? The member will show as Pending.`"
    :confirmLabel="removingMark ? 'Remove Mark' : 'Delete Amount'"
    confirmVariant="danger"
    @confirm="a.confirmDelete"
  />
</template>
