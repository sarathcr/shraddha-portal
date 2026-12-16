<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { AppBadge, AppButton, AppColumn, AppDataTable, type BadgeTone } from '@/shared/components'
import { formatDate } from '@/shared/utils/dateUtils'
import DashboardWidget from './DashboardWidget.vue'
import { deriveEventStatus } from '../utils/dashboardCalculations'
import type {
  DashboardEventDto,
  DashboardEventStatus,
  WidgetStatus,
} from '../types/dashboard.types'

const props = withDefaults(
  defineProps<{
    events: DashboardEventDto[] | null
    status?: WidgetStatus
    error?: string | null
    now?: Date
  }>(),
  { status: 'ready', error: null, now: () => new Date() },
)
defineEmits<{ (e: 'retry'): void }>()

const router = useRouter()

const TONES: Record<DashboardEventStatus, BadgeTone> = {
  Completed: 'success',
  Upcoming: 'brand',
  Ongoing: 'warning',
  Pending: 'neutral',
  Postponed: 'neutral',
  Cancelled: 'danger',
}

const rows = computed(() =>
  (props.events ?? []).map((event) => ({
    ...event,
    displayStatus: deriveEventStatus(event, props.now),
  })),
)

const viewAll = (): void => void router.push('/events')
</script>

<template>
  <DashboardWidget
    title="Recent Events"
    description="Upcoming schedules and executed club activities"
    :status="status"
    :error="error"
    empty-title="No events registered yet"
    empty-icon="pi pi-calendar"
    @retry="$emit('retry')"
  >
    <template #actions>
      <AppButton
        label="View All"
        icon="pi pi-arrow-right"
        variant="ghost"
        size="small"
        @click="viewAll"
      />
    </template>

    <div class="overflow-x-auto">
      <AppDataTable :value="rows" :rows="5" responsiveLayout="scroll" class="p-datatable-sm w-full">
        <AppColumn field="name" header="Event Name">
          <template #body="{ data }">
            <span class="text-role-label font-semibold text-neutral-text">{{ data.name }}</span>
          </template>
        </AppColumn>
        <AppColumn field="eventTypeName" header="Category">
          <template #body="{ data }">
            <AppBadge :value="data.eventTypeName" tone="neutral" size="sm" />
          </template>
        </AppColumn>
        <AppColumn field="startDate" header="Date">
          <template #body="{ data }">
            <span class="whitespace-nowrap text-role-caption text-neutral-text-muted">
              <i class="pi pi-calendar mr-1" aria-hidden="true"></i>{{ formatDate(data.startDate) }}
            </span>
          </template>
        </AppColumn>
        <AppColumn field="displayStatus" header="Status">
          <template #body="{ data }">
            <AppBadge
              :value="data.displayStatus"
              :tone="TONES[data.displayStatus as DashboardEventStatus]"
              size="sm"
            />
          </template>
        </AppColumn>
      </AppDataTable>
    </div>
  </DashboardWidget>
</template>
