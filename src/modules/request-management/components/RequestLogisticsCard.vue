<script setup lang="ts">
import { computed } from 'vue'
import { SectionCard } from '@/shared/components'
import type { RequestLogisticsView } from '@/modules/request-management/types/request.types'
import { formatSchedule } from '@/shared/utils/dateUtils'

/** Venue and schedule of a request whose type requires event logistics. */
const props = defineProps<{
  logistics: RequestLogisticsView
}>()

const items = computed(() => {
  const { venue, startDate, startTime, endDate, endTime } = props.logistics
  return [
    { label: 'Venue', value: venue || 'N/A' },
    { label: 'Start Date and Time', value: formatSchedule(startDate, startTime) },
    { label: 'End Date and Time', value: formatSchedule(endDate, endTime) },
  ]
})
</script>

<template>
  <SectionCard title="Venue and Schedule" data-testid="request-logistics-card">
    <dl class="grid grid-cols-1 gap-shr-md font-poppins sm:grid-cols-3">
      <div v-for="item in items" :key="item.label" class="flex min-w-0 flex-col gap-shr-xs">
        <dt class="text-role-caption text-neutral-text-muted">{{ item.label }}</dt>
        <dd class="break-words text-role-body font-medium text-neutral-text">{{ item.value }}</dd>
      </div>
    </dl>
  </SectionCard>
</template>
