<script setup lang="ts">
import { computed } from 'vue'
import type { RequestLogisticsView } from '@/modules/request-management/types/request.types'
import { formatSchedule, formatScheduleTime } from '@/shared/utils/dateUtils'

/** Venue and schedule in the request header, for types that require event logistics. */
const props = defineProps<{
  logistics: RequestLogisticsView
}>()

const dateRange = computed(() => {
  const start = formatSchedule(props.logistics.startDate)
  const end = formatSchedule(props.logistics.endDate)
  return start === end ? start : `${start} - ${end}`
})

const timeRange = computed(() => {
  const start = formatScheduleTime(props.logistics.startTime)
  const end = formatScheduleTime(props.logistics.endTime)
  return start === 'N/A' && end === 'N/A' ? start : `${start} - ${end}`
})

const schedule = computed(() => [
  { label: 'Date', icon: 'pi-calendar', value: dateRange.value },
  { label: 'Time', icon: 'pi-clock', value: timeRange.value },
])
</script>

<template>
  <div
    class="flex min-w-0 flex-col items-start gap-shr-xs font-poppins"
    data-testid="request-logistics"
  >
    <span
      class="flex min-w-0 items-start gap-shr-xs text-role-caption font-medium text-neutral-on-fill"
    >
      <i class="pi pi-map-marker mt-0.5 shrink-0" aria-hidden="true"></i>
      <span class="sr-only">Venue:</span>
      <span class="min-w-0 break-words">{{ logistics.venue || 'N/A' }}</span>
    </span>
    <span
      v-for="item in schedule"
      :key="item.label"
      class="flex items-start gap-shr-xs text-role-caption font-medium text-neutral-on-fill"
    >
      <i class="pi mt-0.5 shrink-0" :class="item.icon" aria-hidden="true"></i>
      <span>{{ item.label }}: {{ item.value }}</span>
    </span>
  </div>
</template>

<style scoped>
/* The theme gives `.pi` a fixed size that outranks utilities; match the adjacent text instead */
.pi {
  font-size: inherit;
}
</style>
