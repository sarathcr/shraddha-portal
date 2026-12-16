<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, AppChart } from '@/shared/components'
import DashboardWidget from './DashboardWidget.vue'
import { useRevenueChart } from '../composables/useRevenueChart'
import { formatInr } from '../utils/dashboardCalculations'
import type { FinanceTrendDto, WidgetStatus } from '../types/dashboard.types'

const props = withDefaults(
  defineProps<{ trend: FinanceTrendDto | null; status?: WidgetStatus; error?: string | null }>(),
  { status: 'ready', error: null },
)
defineEmits<{ (e: 'retry'): void }>()

const { chartData, chartOptions, total, summary } = useRevenueChart(computed(() => props.trend))
</script>

<template>
  <DashboardWidget
    title="Financial Stream"
    description="Monthly contributions, sponsorships, and event expenses"
    :status="status"
    :error="error"
    empty-title="No financial activity yet"
    empty-icon="pi pi-chart-bar"
    @retry="$emit('retry')"
  >
    <template #actions>
      <AppBadge :value="`Total: ${formatInr(total)}`" tone="success" size="sm" />
    </template>

    <div class="relative h-64 w-full sm:h-72">
      <AppChart
        v-if="chartData"
        type="bar"
        :data="chartData"
        :options="chartOptions"
        role="img"
        :aria-label="summary"
        class="h-full w-full"
      />
    </div>
    <p class="sr-only" data-testid="chart-summary">{{ summary }}</p>
  </DashboardWidget>
</template>
