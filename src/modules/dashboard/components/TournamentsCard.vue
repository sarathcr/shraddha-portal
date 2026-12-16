<script setup lang="ts">
import { AppBadge, AppProgressBar, type BadgeTone, NoData, SectionCard } from '@/shared/components'
import { formatDate } from '@/shared/utils/dateUtils'
import DashboardWidget from './DashboardWidget.vue'
import type {
  DashboardTournamentDto,
  TournamentStatus,
  WidgetStatus,
} from '../types/dashboard.types'

/**
 * Mock data when `enabled`; otherwise a Coming Soon state with no navigation or actions.
 * There is no tournaments route yet, so there is no View All.
 */
withDefaults(
  defineProps<{
    enabled: boolean
    tournaments: DashboardTournamentDto[] | null
    status?: WidgetStatus
    error?: string | null
  }>(),
  { status: 'ready', error: null },
)
defineEmits<{ (e: 'retry'): void }>()

const TONES: Record<TournamentStatus, BadgeTone> = {
  'In Progress': 'warning',
  Upcoming: 'brand',
  Completed: 'success',
}

const range = (t: DashboardTournamentDto): string =>
  `${formatDate(t.startDate)} - ${formatDate(t.endDate)}`
</script>

<template>
  <SectionCard
    v-if="!enabled"
    title="Active Tournaments"
    description="Championship progression and participant engagement"
    class="w-full"
    data-testid="tournaments-coming-soon"
  >
    <NoData size="sm" icon="pi pi-trophy" title="Coming Soon" />
  </SectionCard>

  <DashboardWidget
    v-else
    title="Active Tournaments"
    description="Championship progression and participant engagement"
    :status="status"
    :error="error"
    empty-title="No tournaments yet"
    empty-icon="pi pi-trophy"
    @retry="$emit('retry')"
  >
    <ul class="flex flex-col gap-shr-md">
      <li
        v-for="tournament in tournaments ?? []"
        :key="tournament.id"
        class="flex flex-col gap-shr-sm rounded-shr-12 border border-neutral-divider bg-neutral-background p-shr-md"
      >
        <div class="flex items-start justify-between gap-shr-sm">
          <div class="flex min-w-0 flex-col">
            <h4 class="text-role-label font-semibold text-neutral-text">{{ tournament.title }}</h4>
            <p class="text-role-caption text-neutral-text-muted">
              {{ range(tournament) }} • {{ tournament.participantsCount }} Teams
            </p>
          </div>
          <AppBadge
            :value="tournament.status"
            :tone="TONES[tournament.status]"
            size="sm"
            class="shrink-0"
          />
        </div>
        <div class="flex items-center gap-shr-md">
          <AppProgressBar
            class="dashboard-progress grow"
            size="sm"
            :value="tournament.progress"
            :aria-label="`${tournament.title} progress ${tournament.progress}%`"
          />
          <span
            class="min-w-10 text-right text-role-caption font-semibold text-neutral-text-secondary"
          >
            {{ tournament.progress }}%
          </span>
        </div>
      </li>
    </ul>
  </DashboardWidget>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .dashboard-progress :deep(*) {
    transition: none !important;
    animation: none !important;
  }
}
</style>
