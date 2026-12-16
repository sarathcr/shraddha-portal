<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { AppButton } from '@/shared/components'
import DashboardWidget from './DashboardWidget.vue'
import { formatDateTime } from '@/shared/utils/dateUtils'
import type {
  DashboardActivityDto,
  DashboardActivityType,
  WidgetStatus,
} from '../types/dashboard.types'

const props = withDefaults(
  defineProps<{
    activities: DashboardActivityDto[] | null
    status?: WidgetStatus
    error?: string | null
    now?: Date
    canViewAll?: boolean
  }>(),
  { status: 'ready', error: null, now: () => new Date(), canViewAll: false },
)
defineEmits<{ (e: 'retry'): void }>()

const router = useRouter()
const viewAll = (): void => void router.push('/activities')

const ICONS: Record<DashboardActivityType, { icon: string; tone: string }> = {
  request: { icon: 'pi pi-wallet', tone: 'bg-amber-50 text-amber-700' },
  approval: { icon: 'pi pi-check-circle', tone: 'bg-green-50 text-semantic-success' },
  member: { icon: 'pi pi-user-plus', tone: 'bg-brand-primary-light text-brand-primary' },
  fund: { icon: 'pi pi-money-bill', tone: 'bg-green-50 text-semantic-success' },
  event: { icon: 'pi pi-calendar', tone: 'bg-brand-primary-light text-brand-primary' },
}

const dayKey = (date: Date): string => date.toDateString()

const periodOf = (iso: string): 'Today' | 'Yesterday' | 'Earlier' => {
  const day = dayKey(new Date(iso))
  if (day === dayKey(props.now)) return 'Today'
  if (day === dayKey(new Date(props.now.getTime() - 86_400_000))) return 'Yesterday'
  return 'Earlier'
}

const timeLabel = (iso: string): string => {
  const minutes = Math.round((props.now.getTime() - new Date(iso).getTime()) / 60_000)
  if (minutes >= 0 && minutes < 60) return `${Math.max(minutes, 1)}m ago`
  if (minutes >= 60 && minutes < 24 * 60 && periodOf(iso) === 'Today')
    return `${Math.floor(minutes / 60)}h ago`
  return formatDateTime(iso)
}

const groups = computed(() =>
  (['Today', 'Yesterday', 'Earlier'] as const)
    .map((period) => ({
      period,
      items: (props.activities ?? []).filter((item) => periodOf(item.occurredAt) === period),
    }))
    .filter((group) => group.items.length > 0),
)
</script>

<template>
  <DashboardWidget
    title="Recent Activity"
    description="Latest requests, approvals and updates"
    :status="status"
    :error="error"
    empty-title="No recent activity"
    empty-icon="pi pi-bell"
    @retry="$emit('retry')"
  >
    <template v-if="canViewAll" #actions>
      <AppButton
        label="View All"
        icon="pi pi-arrow-right"
        variant="ghost"
        size="small"
        @click="viewAll"
      />
    </template>

    <div class="flex flex-col gap-shr-lg">
      <section v-for="group in groups" :key="group.period" :aria-label="group.period">
        <h4 class="mb-shr-sm text-role-caption font-semibold uppercase text-neutral-text-muted">
          {{ group.period }}
        </h4>
        <ul class="flex flex-col gap-shr-sm">
          <li v-for="item in group.items" :key="item.id" class="flex items-start gap-shr-md">
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-shr-8"
              :class="ICONS[item.type].tone"
              aria-hidden="true"
            >
              <i :class="ICONS[item.type].icon" class="text-role-label"></i>
            </span>
            <div class="flex min-w-0 flex-col gap-0.5">
              <p class="text-role-label font-medium text-neutral-text">{{ item.title }}</p>
              <p v-if="item.detail" class="text-role-caption text-neutral-text-secondary">
                {{ item.detail }}
              </p>
              <span class="text-role-caption text-neutral-text-muted">{{
                timeLabel(item.occurredAt)
              }}</span>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </DashboardWidget>
</template>
