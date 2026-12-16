<script setup lang="ts">
import { computed, ref } from 'vue'
import { AppBadge, AppButton, ScreenshotPreviewDialog, SectionCard } from '@/shared/components'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'
import { formatRupees, transferStatusBadge } from '@/modules/finance/utils/collectionDisplay'
import type { FundTransferDetailsDto } from '@/modules/request-management/types/request.types'

/**
 * The transfer behind a Fund Transfer request, shown on the approval page in place of the
 * description: the fund group, its collection, the amount and proof, and the transfer status.
 */
const props = defineProps<{ transfer: FundTransferDetailsDto }>()

const previewOpen = ref(false)
const status = computed(() => transferStatusBadge(props.transfer.transferStatus))
const rows = computed(() => {
  const t = props.transfer
  return [
    { key: 'fund-group', label: 'Fund group', value: t.fundGroupName },
    { key: 'coordinator', label: 'Coordinator', value: t.coordinatorName || '—' },
    { key: 'collection', label: 'Collection', value: t.collectionLabel },
    {
      key: 'collection-type',
      label: 'Collection type',
      value: t.collectionKind === 'voluntary' ? 'Voluntary' : 'Monthly',
    },
    { key: 'committee', label: 'Committee year', value: t.committeeYear || '—' },
    { key: 'paid', label: 'Members paid', value: `${t.paidCount} of ${t.memberCount} paid` },
    {
      key: 'submitted',
      label: 'Submitted',
      value: `${t.transferredByName} · ${formatDateTimeIST(t.transferredOn)}`,
    },
  ]
})
</script>

<template>
  <SectionCard title="Fund Transfer" icon="pi pi-wallet" data-testid="fund-transfer-card">
    <div class="flex flex-col gap-shr-md font-poppins">
      <div class="flex flex-wrap items-center justify-between gap-shr-md">
        <div class="flex flex-col">
          <span class="text-role-caption text-neutral-text-muted">Amount</span>
          <span
            class="text-role-section-heading font-semibold tabular-nums text-brand-primary"
            data-testid="fund-transfer-amount"
            >{{ formatRupees(transfer.amount) }}</span
          >
        </div>
        <AppBadge :value="status.label" :tone="status.tone" data-testid="fund-transfer-status" />
      </div>

      <dl class="grid grid-cols-1 gap-x-shr-lg gap-y-shr-sm sm:grid-cols-2">
        <div
          v-for="row in rows"
          :key="row.key"
          class="flex flex-col"
          :data-testid="`fund-transfer-${row.key}`"
        >
          <dt class="text-role-caption text-neutral-text-muted">{{ row.label }}</dt>
          <dd class="text-role-body text-neutral-text">{{ row.value }}</dd>
        </div>
      </dl>

      <AppButton
        label="View screenshot"
        icon="pi pi-image"
        variant="ghost"
        size="small"
        class="self-start"
        :title="transfer.screenshotName"
        data-testid="fund-transfer-screenshot"
        @click="previewOpen = true"
      />
      <ScreenshotPreviewDialog
        v-model:visible="previewOpen"
        :url="transfer.screenshotUrl"
        :name="transfer.screenshotName"
      />
    </div>
  </SectionCard>
</template>
