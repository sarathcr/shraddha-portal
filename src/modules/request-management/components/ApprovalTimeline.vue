<script setup lang="ts">
import { computed } from 'vue'
import { AppAlert, AppBadge, RichTextContent, SectionCard } from '@/shared/components'
import { stageStatusTone, statusLabel } from '@/modules/request-management/utils/statusBadge'
import type {
  ApprovalStageDto,
  StageStatus,
} from '@/modules/request-management/types/request.types'

const props = defineProps<{
  stages: ApprovalStageDto[]
}>()

const sortedStages = computed(() => [...props.stages].sort((a, b) => a.sequence - b.sequence))

const allStagesCompleted = computed(
  (): boolean => props.stages.length > 0 && props.stages.every((s) => s.status === 'Completed'),
)

const lastCompletedStage = computed(() =>
  allStagesCompleted.value ? sortedStages.value[sortedStages.value.length - 1] : null,
)

// The connector runs down from each marker to the next one, so the final row has none
const hasConnector = (index: number): boolean =>
  index < sortedStages.value.length - 1 || allStagesCompleted.value

const MARKER_CLASSES: Record<StageStatus, string> = {
  Completed: 'bg-semantic-success text-neutral-on-fill',
  Active: 'bg-brand-primary text-neutral-on-fill ring-4 ring-brand-primary/20',
  ConcernRaised: 'bg-semantic-warning text-neutral-on-fill ring-4 ring-semantic-warning/20',
  Cancelled: 'bg-semantic-error text-neutral-on-fill',
  Upcoming: 'bg-neutral-background text-neutral-text-muted border border-neutral-border',
}

const STAGE_ICONS: Record<StageStatus, string> = {
  Completed: 'pi pi-check',
  Active: 'pi pi-spinner pi-spin',
  ConcernRaised: 'pi pi-exclamation-triangle',
  Cancelled: 'pi pi-times',
  Upcoming: 'pi pi-clock',
}

const formatDate = (isoDate?: string | null): string => {
  if (!isoDate) return ''
  const d = new Date(isoDate)
  return Number.isNaN(d.getTime())
    ? isoDate
    : d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
}
</script>

<template>
  <SectionCard class="approval-timeline" title="Approval Progress">
    <template #actions>
      <span class="font-poppins text-role-caption text-neutral-text-muted">
        Sequential Multi-Stage Workflow
      </span>
    </template>

    <ol class="flex flex-col">
      <li
        v-for="(stage, index) in sortedStages"
        :key="stage.id || stage.sequence"
        :data-testid="`timeline-stage-${stage.sequence}`"
        class="flex gap-shr-md"
      >
        <!-- Marker column: the connector segment is centred under the marker by the flex column -->
        <div class="flex shrink-0 flex-col items-center">
          <div
            class="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full font-poppins font-bold shadow-shr-subtle transition-colors sm:size-10"
            :class="MARKER_CLASSES[stage.status] ?? MARKER_CLASSES.Upcoming"
            data-testid="timeline-marker"
          >
            <i
              :class="STAGE_ICONS[stage.status] ?? STAGE_ICONS.Upcoming"
              class="text-shr-xs sm:text-shr-sm"
              aria-hidden="true"
            ></i>
          </div>
          <div
            v-if="hasConnector(index)"
            class="w-0.5 flex-1 bg-neutral-divider"
            aria-hidden="true"
            data-testid="timeline-connector"
          ></div>
        </div>

        <!-- Stage card; bottom padding is the gap to the next row, so the connector meets its marker -->
        <div class="min-w-0 flex-1" :class="hasConnector(index) ? 'pb-shr-2xl' : ''">
          <div class="rounded-shr-12 border p-shr-md transition-all border-brand-primary/40">
            <div class="flex flex-col justify-between gap-shr-sm sm:flex-row sm:items-center">
              <div class="flex min-w-0 flex-wrap items-center gap-shr-sm">
                <span
                  class="break-words font-poppins text-role-body font-semibold text-neutral-text"
                >
                  Stage {{ stage.sequence }}: {{ stage.title }}
                </span>
                <AppBadge
                  :data-testid="`stage-tag-${stage.sequence}`"
                  :value="statusLabel(stage.status)"
                  :tone="stageStatusTone(stage.status)"
                  size="sm"
                />
              </div>

              <span
                v-if="stage.actionDate"
                class="shrink-0 font-poppins text-role-caption text-neutral-text-muted"
              >
                {{ formatDate(stage.actionDate) }}
              </span>
            </div>

            <div
              class="mt-shr-xs flex min-w-0 flex-wrap items-center gap-x-shr-sm font-poppins text-role-caption text-neutral-text-muted"
            >
              <i class="pi pi-user text-shr-xs" aria-hidden="true"></i>
              <span class="font-medium text-neutral-text-secondary">{{ stage.approverName }}</span>
              <span v-if="stage.approverEmail" class="min-w-0 break-all"
                >&bull; {{ stage.approverEmail }}</span
              >
            </div>

            <!-- Comment / reason -->
            <template v-if="stage.comment">
              <AppAlert
                v-if="stage.status === 'ConcernRaised' || stage.status === 'Cancelled'"
                :tone="stage.status === 'ConcernRaised' ? 'warning' : 'error'"
                :title="stage.status === 'ConcernRaised' ? 'Concern Raised' : 'Cancellation Reason'"
                class="mt-shr-sm"
              >
                <RichTextContent
                  :content="stage.comment"
                  :data-testid="`stage-comment-${stage.sequence}`"
                />
              </AppAlert>
              <div
                v-else
                class="mt-shr-sm rounded-shr-8 border border-neutral-divider bg-neutral-background p-shr-sm font-poppins text-role-caption text-neutral-text-secondary"
              >
                <span class="mb-shr-xs block font-semibold">Approver Note:</span>
                <RichTextContent
                  :content="stage.comment"
                  :data-testid="`stage-comment-${stage.sequence}`"
                />
              </div>
            </template>
          </div>
        </div>
      </li>

      <!-- Workflow complete milestone, the final row when every stage is approved -->
      <li
        v-if="allStagesCompleted"
        data-testid="timeline-completed-milestone"
        class="flex gap-shr-md"
      >
        <div class="flex shrink-0 flex-col items-center">
          <div
            class="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-semantic-success text-neutral-on-fill shadow-shr-subtle sm:size-10"
            data-testid="timeline-marker"
          >
            <i class="pi pi-check text-shr-xs font-bold sm:text-shr-sm" aria-hidden="true"></i>
          </div>
        </div>

        <div
          class="min-w-0 flex-1 rounded-shr-12 border border-semantic-success/40 bg-semantic-success-light p-shr-md"
        >
          <div class="flex flex-col justify-between gap-shr-sm sm:flex-row sm:items-center">
            <div class="flex flex-wrap items-center gap-shr-sm">
              <span class="font-poppins text-role-body font-semibold text-semantic-success">
                Workflow Complete
              </span>
              <AppBadge value="Completed" tone="success" size="sm" />
            </div>

            <span
              v-if="lastCompletedStage?.actionDate"
              class="shrink-0 font-poppins text-role-caption text-neutral-text-muted"
            >
              {{ formatDate(lastCompletedStage.actionDate) }}
            </span>
          </div>

          <p class="mt-shr-xs font-poppins text-role-caption text-neutral-text-secondary">
            All approval flow stages successfully completed and verified.
          </p>
        </div>
      </li>
    </ol>
  </SectionCard>
</template>
