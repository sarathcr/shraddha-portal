<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, AppProgressBar, RichTextContent, SectionCard } from '@/shared/components'
import { stageStatusTone, statusLabel } from '@/modules/request-management/utils/statusBadge'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'
import type {
  ApprovalStageDto,
  StageStatus,
} from '@/modules/request-management/types/request.types'

/**
 * Compact approval progress for the side panel of the approval and request screens: a progress
 * bar, then one row per stage.
 */
const props = defineProps<{
  stages: ApprovalStageDto[]
  /** A cancellation awaits the requester, so no stage can act */
  paused?: boolean
}>()

const sortedStages = computed(() => [...props.stages].sort((a, b) => a.sequence - b.sequence))
const completedCount = computed(
  () => props.stages.filter((stage) => stage.status === 'Completed').length,
)
const percent = computed((): number =>
  props.stages.length ? Math.round((completedCount.value / props.stages.length) * 100) : 0,
)
const isComplete = computed(
  (): boolean => props.stages.length > 0 && completedCount.value === props.stages.length,
)

const MARKER_CLASSES: Record<StageStatus, string> = {
  Completed: 'bg-semantic-success text-neutral-on-fill',
  Active: 'bg-brand-primary text-neutral-on-fill ring-2 ring-brand-primary/20',
  ConcernRaised: 'bg-semantic-warning text-neutral-on-fill ring-2 ring-semantic-warning/20',
  Cancelled: 'bg-semantic-error text-neutral-on-fill',
  Upcoming: 'border border-neutral-border bg-neutral-surface text-neutral-text-muted',
}

const STAGE_ICONS: Record<StageStatus, string> = {
  Completed: 'pi pi-check',
  Active: 'pi pi-hourglass',
  ConcernRaised: 'pi pi-exclamation-triangle',
  Cancelled: 'pi pi-times',
  Upcoming: '',
}

// The row being worked on now stands out from the rest
const isCurrent = (stage: ApprovalStageDto): boolean =>
  stage.status === 'Active' || stage.status === 'ConcernRaised'

const hasConnector = (index: number): boolean => index < sortedStages.value.length - 1
</script>

<template>
  <SectionCard title="Approval Progress">
    <template #actions>
      <AppBadge
        data-testid="progress-count"
        :value="`${completedCount}/${stages.length} approved`"
        :tone="isComplete ? 'success' : 'neutral'"
        size="sm"
      />
    </template>

    <div class="flex flex-col gap-shr-xs">
      <AppProgressBar
        :value="percent"
        size="sm"
        :aria-label="`${percent}% of approval stages completed`"
        data-testid="progress-bar"
      />
      <span class="font-poppins text-role-caption text-neutral-text-muted">
        {{ isComplete ? 'All stages approved' : `${percent}% complete` }}
      </span>
      <span
        v-if="paused"
        class="font-poppins text-role-caption font-semibold text-semantic-warning"
        data-testid="progress-paused"
      >
        Flow paused until the requester responds
      </span>
    </div>

    <ol class="flex flex-col">
      <li
        v-for="(stage, index) in sortedStages"
        :key="stage.id || stage.sequence"
        :data-testid="`timeline-stage-${stage.sequence}`"
        class="flex gap-shr-sm"
      >
        <div class="flex shrink-0 flex-col items-center">
          <div
            class="mt-2.5 flex size-6 shrink-0 items-center justify-center rounded-full font-poppins text-role-caption font-semibold shadow-shr-subtle"
            :class="MARKER_CLASSES[stage.status] ?? MARKER_CLASSES.Upcoming"
            data-testid="timeline-marker"
          >
            <!-- Same marker as History: a small icon with room around it inside the circle -->
            <i
              v-if="STAGE_ICONS[stage.status]"
              :class="STAGE_ICONS[stage.status]"
              class="timeline-marker-icon"
              aria-hidden="true"
            ></i>
            <span v-else>{{ stage.sequence }}</span>
          </div>
          <div
            v-if="hasConnector(index)"
            class="my-shr-xs w-0.5 flex-1 rounded-full"
            :class="stage.status === 'Completed' ? 'bg-semantic-success' : 'bg-neutral-divider'"
            aria-hidden="true"
            data-testid="timeline-connector"
          ></div>
        </div>

        <div
          class="mb-shr-sm flex min-w-0 flex-1 flex-col gap-shr-xs rounded-shr-12 p-shr-md"
          :class="isCurrent(stage) ? 'bg-brand-primary-light' : ''"
        >
          <div class="flex min-w-0 flex-col gap-shr-xs">
            <div class="flex min-w-0 items-start justify-between gap-shr-sm">
              <div class="min-w-0 flex-1 break-words font-poppins font-semibold text-neutral-text">
                {{ stage.approverName }}
              </div>
              <AppBadge
                class="shrink-0"
                :data-testid="`stage-tag-${stage.sequence}`"
                :value="statusLabel(stage.status)"
                :tone="stageStatusTone(stage.status)"
                size="sm"
              />
            </div>
            <p
              class="min-w-0 break-words font-poppins text-role-caption text-neutral-text-secondary"
            >
              {{ stage.title }}
            </p>
          </div>

          <span
            v-if="stage.actionDate"
            class="font-poppins text-role-caption text-neutral-text-muted"
          >
            {{ formatDateTimeIST(stage.actionDate) }}
          </span>

          <RichTextContent
            v-if="stage.comment"
            :content="stage.comment"
            class="rounded-shr-8 border border-neutral-divider bg-neutral-surface p-shr-sm font-poppins text-role-caption text-neutral-text-secondary"
            :data-testid="`stage-comment-${stage.sequence}`"
          />
        </div>
      </li>
    </ol>
  </SectionCard>
</template>

<style scoped>
/* PrimeVue's unlayered `.pi { font-size }` beats Tailwind utilities, so a text-* class
   left the icon filling its circle; this scoped rule is more specific. */
.timeline-marker-icon {
  font-size: var(--text-shr-2xs);
}
</style>
