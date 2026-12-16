<script setup lang="ts">
import AppBadge from '@/shared/components/AppBadge.vue'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'
import {
  committeePeriodLabel,
  committeeStatusLabel,
  committeeStatusTone,
} from '../utils/committeeDisplay'

defineProps<{ committee: FundCollectionCommitteeDto }>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-shr-sm font-poppins" data-testid="committee-context">
    <span class="text-role-label font-semibold text-neutral-text">
      Committee {{ committee.year }}
    </span>
    <span class="text-role-caption text-neutral-text-muted">
      {{ committeePeriodLabel(committee) }}
    </span>
    <AppBadge
      size="sm"
      :tone="committeeStatusTone(committee)"
      :value="committeeStatusLabel(committee)"
    />
  </div>
</template>
