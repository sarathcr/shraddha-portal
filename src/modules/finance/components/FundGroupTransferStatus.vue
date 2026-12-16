<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge } from '@/shared/components'
import { transferStatusBadge } from '../utils/collectionDisplay'
import type { FundGroupCollectionDto } from '../types/fundCollection.types'

/**
 * The right end of a fund group's accordion header: the "View request" link (for an awaiting or
 * transferred group whose request the viewer can open), the transfer status and the chevron. It renders in
 * `AccordionRow`'s actions slot, outside the toggle button, so the link is never nested in it.
 */
const props = defineProps<{ group: FundGroupCollectionDto; expanded: boolean }>()

const emit = defineEmits<{ (e: 'toggle'): void }>()

const transfer = computed(() => transferStatusBadge(props.group.transferStatus))
/** Only for an awaiting or transferred group, and only when the viewer can open the request */
const requestId = computed(() => {
  const transfer = props.group.transfer
  if (props.group.transferStatus === 'not-transferred' || !transfer?.canViewRequest) return null
  return transfer.approvalRequestId
})
</script>

<template>
  <span class="flex shrink-0 items-center gap-shr-sm font-poppins" data-testid="group-badges">
    <RouterLink
      v-if="requestId"
      :to="`/approvals/${requestId}`"
      class="inline-flex items-center gap-shr-xs whitespace-nowrap text-role-label font-medium text-brand-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      :aria-label="`View the transfer request for ${group.fundGroupName}`"
      :data-testid="`transfer-request-link-${group.fundGroupId}`"
    >
      <i class="pi pi-file-check" aria-hidden="true"></i>View request
    </RouterLink>
    <AppBadge :value="transfer.label" :tone="transfer.tone" data-testid="group-transfer-status" />
    <!-- Decorative: keyboard and screen readers use the row's toggle button -->
    <i
      class="pi cursor-pointer px-shr-xs text-neutral-text-muted"
      :class="expanded ? 'pi-chevron-up' : 'pi-chevron-down'"
      aria-hidden="true"
      data-testid="group-chevron"
      @click="emit('toggle')"
    ></i>
  </span>
</template>
