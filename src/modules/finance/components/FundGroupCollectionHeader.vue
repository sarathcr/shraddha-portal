<script setup lang="ts">
import { computed } from 'vue'
import CollectionStatBlock from './CollectionStatBlock.vue'
import { formatRupees } from '../utils/collectionDisplay'
import type { FundGroupCollectionDto } from '../types/fundCollection.types'

/**
 * The toggle part of a fund group's accordion header: initials, name and coordinator, then
 * Collected / Expected / Paid left-aligned (Expected is omitted for voluntary). Under 640px the
 * figures wrap to their own left-aligned line. The View request link, transfer status and chevron
 * are in `FundGroupTransferStatus`, outside the toggle button.
 */
const props = defineProps<{ group: FundGroupCollectionDto }>()

const initials = computed(() =>
  props.group.fundGroupName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join(''),
)
</script>

<template>
  <span
    class="flex w-full flex-wrap items-center gap-x-shr-lg gap-y-shr-sm font-poppins"
    data-testid="group-header"
  >
    <span class="flex min-w-0 items-center gap-shr-md" data-testid="group-identity">
      <span
        class="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-role-label font-semibold text-brand-primary"
        aria-hidden="true"
        data-testid="group-initials"
        >{{ initials }}</span
      >
      <span class="flex min-w-0 flex-col">
        <span class="truncate text-role-body font-semibold text-neutral-text">
          {{ group.fundGroupName }}
        </span>
        <span class="truncate text-role-caption text-neutral-text-muted">
          {{ group.coordinatorName ? `Coordinator: ${group.coordinatorName}` : 'No coordinator' }}
        </span>
      </span>
    </span>

    <span
      class="flex w-full items-center justify-start gap-x-shr-lg sm:w-auto sm:border-l sm:border-neutral-divider sm:pl-shr-lg"
      data-testid="group-stats"
    >
      <CollectionStatBlock
        label="Collected"
        :value="formatRupees(group.collectedAmount)"
        emphasis
        data-testid="stat-collected"
      />
      <CollectionStatBlock
        v-if="group.expectedAmount !== null"
        label="Expected"
        :value="formatRupees(group.expectedAmount)"
        data-testid="stat-expected"
      />
      <CollectionStatBlock
        label="Paid"
        :value="`${group.paidCount} of ${group.memberCount}`"
        data-testid="stat-paid"
      />
    </span>
  </span>
</template>
