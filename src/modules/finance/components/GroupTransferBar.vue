<script setup lang="ts">
import { computed, ref } from 'vue'
import { AppButton, ScreenshotPreviewDialog } from '@/shared/components'
import { formatDate } from '@/shared/utils/dateUtils'
import { formatRupees } from '../utils/collectionDisplay'
import type { FundGroupCollectionDto } from '../types/fundCollection.types'

/**
 * Above a group's members: Transfer to Treasurer (when allowed and nothing is awaiting or
 * approved; enabled only when the API says the group can transfer) at the right end, after a
 * rejection's reason; then the transfer awaiting the Treasurer's approval, or the approved one.
 */
const props = defineProps<{ group: FundGroupCollectionDto; allowTransfer: boolean }>()

const emit = defineEmits<{
  (e: 'transfer', group: FundGroupCollectionDto): void
}>()

/** The transfer to show as details: awaiting approval or approved */
const shown = computed(() => {
  const transfer = props.group.transfer
  return transfer && transfer.status !== 'rejected' ? transfer : null
})
const rejected = computed(() =>
  props.group.transfer?.status === 'rejected' ? props.group.transfer : null,
)

const previewOpen = ref(false)

const hintId = computed(() => `transfer-hint-${props.group.fundGroupId}`)
const hint = computed(() => {
  if (props.group.canTransfer) return ''
  const fullyPaid = props.group.paidCount === props.group.memberCount
  return fullyPaid && props.group.collectedAmount <= 0
    ? 'Nothing to transfer.'
    : 'Available when every member is paid, marked as paid, or marked as not paid.'
})
</script>

<template>
  <div class="flex flex-col gap-shr-sm font-poppins" data-testid="transfer-bar">
    <p
      v-if="rejected"
      class="text-role-caption text-semantic-error"
      role="status"
      data-testid="transfer-rejected"
    >
      The Treasurer rejected the transfer of {{ formatRupees(rejected.amount)
      }}{{ rejected.rejectionReason ? `: ${rejected.rejectionReason}` : '.' }}
    </p>
    <!-- The hint and Transfer to Treasurer at the right end -->
    <div
      v-if="allowTransfer && !shown"
      class="flex flex-wrap items-center justify-end gap-shr-md text-right"
      data-testid="transfer-actions"
    >
      <span
        v-if="hint"
        :id="hintId"
        class="text-role-caption text-neutral-text-muted"
        data-testid="transfer-hint"
        >{{ hint }}</span
      >
      <span v-tooltip.top="hint || undefined">
        <AppButton
          label="Transfer to Treasurer"
          icon="pi pi-send"
          variant="primary"
          size="small"
          :disabled="!group.canTransfer"
          :aria-describedby="hint ? hintId : undefined"
          :data-testid="`transfer-${group.fundGroupId}`"
          @click="emit('transfer', group)"
        />
      </span>
    </div>
    <div
      v-if="shown"
      class="flex flex-wrap items-center justify-between gap-shr-md rounded-shr-12 border border-neutral-divider px-shr-md py-shr-sm font-poppins text-role-label"
      :data-testid="shown.status === 'approved' ? 'transfer-details' : 'transfer-awaiting'"
    >
      <div class="flex flex-col gap-shr-xs">
        <div class="flex flex-wrap items-center gap-x-shr-md gap-y-shr-xs">
          <span class="font-semibold text-neutral-text">
            {{ shown.status === 'approved' ? 'Transferred' : 'Submitted' }}
            {{ formatRupees(shown.amount) }}
          </span>
          <span class="text-neutral-text-secondary">{{ formatDate(shown.transferredOn) }}</span>
          <span class="text-neutral-text-secondary">by {{ shown.transferredByName }}</span>
        </div>
        <span
          v-if="shown.status === 'approved'"
          class="text-role-caption text-neutral-text-muted"
          data-testid="transfer-approved-by"
          >Approved by {{ shown.approvedByName ?? '—' }} on {{ formatDate(shown.approvedOn) }}</span
        >
        <span
          v-else
          class="inline-flex items-center gap-shr-xs text-role-caption text-semantic-warning"
          data-testid="transfer-awaiting-note"
          ><i class="pi pi-clock" aria-hidden="true"></i>Awaiting Treasurer approval</span
        >
      </div>
      <AppButton
        label="View screenshot"
        icon="pi pi-image"
        variant="ghost"
        size="small"
        :title="shown.screenshotName"
        :data-testid="`view-screenshot-${group.fundGroupId}`"
        @click="previewOpen = true"
      />
      <ScreenshotPreviewDialog
        v-model:visible="previewOpen"
        :url="shown.screenshotUrl"
        :name="shown.screenshotName"
      />
    </div>
  </div>
</template>
