<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, SectionCard } from '@/shared/components'
import RequestLogisticsSummary from './RequestLogisticsSummary.vue'
import { requestStatusTone, statusLabel } from '@/modules/request-management/utils/statusBadge'
import type { RequestDto, ApprovalStageDto } from '@/modules/request-management/types/request.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils.ts'

const props = defineProps<{
  request: RequestDto
  activeStage?: ApprovalStageDto | null
  isConcernMode?: boolean
  isWorkflowConcluded?: boolean
}>()

// A pending cancellation pauses the flow until the requester responds
const isPaused = computed((): boolean => props.request.cancellation?.status === 'Pending')

const progressCaption = computed((): string => {
  if (isPaused.value) return 'Flow Paused'
  if (props.isConcernMode) return 'Concern Raised'
  return props.isWorkflowConcluded ? 'Concluded' : 'Action Required'
})
</script>

<template>
  <!-- Blue banner like Event Details; text uses the on-fill (white) token -->
  <SectionCard class="detail-banner-surface">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-shr-sm">
      <div class="flex min-w-0 flex-col gap-1">
        <div class="flex items-center gap-2 font-poppins text-role-caption text-neutral-on-fill/80">
          <span>Submitted {{ formatDateTimeIST(request.createdAt) }}</span>
        </div>
        <h2
          data-testid="approval-detail-title"
          class="break-words font-poppins text-role-section-heading font-semibold text-neutral-on-fill"
        >
          {{ request.title }}
        </h2>
        <div class="flex flex-wrap items-center gap-shr-sm">
          <AppBadge
            v-if="isPaused"
            data-testid="flow-paused-badge"
            value="Flow Paused"
            tone="warning"
          />
          <AppBadge
            v-if="request.status === 'ConcernRaised'"
            data-testid="concern-raised-badge"
            value="Concern Raised"
            tone="warning"
          />
          <AppBadge
            v-else-if="!activeStage"
            :value="statusLabel(request.status)"
            :tone="requestStatusTone(request.status)"
          />
        </div>
      </div>

      <RequestLogisticsSummary
        v-if="request.logistics"
        :logistics="request.logistics"
        class="sm:max-w-9/20 sm:shrink-0"
      />
    </div>

    <!-- Metadata Strip -->
    <div
      class="grid grid-cols-1 gap-4 pt-4 border-t border-neutral-on-fill/25 font-poppins"
      :class="request.currentApproverName ? 'sm:grid-cols-3' : 'sm:grid-cols-2'"
    >
      <div class="flex flex-col gap-0.5">
        <span class="text-role-caption text-neutral-on-fill/80">Requester</span>
        <span class="text-role-body font-medium text-neutral-on-fill truncate">
          {{ request.createdBy }}
        </span>
        <span class="text-role-caption text-neutral-on-fill/80 truncate">
          {{ request.creatorEmail }}
        </span>
      </div>

      <div
        v-if="request.currentApproverName"
        class="flex flex-col gap-0.5"
        data-testid="current-assignee"
      >
        <span class="text-role-caption text-neutral-on-fill/80">Current Assignee</span>
        <span class="text-role-body font-semibold text-neutral-on-fill truncate">
          {{ request.currentApproverName }}
        </span>
        <span
          v-if="request.currentApproverEmail"
          class="text-role-caption text-neutral-on-fill/80 truncate"
        >
          {{ request.currentApproverEmail }}
        </span>
      </div>

      <div class="flex flex-col gap-0.5">
        <span class="text-role-caption text-neutral-on-fill/80">Workflow Progress</span>
        <span class="text-role-body font-medium text-neutral-on-fill">
          Stage {{ request.currentStageSequence }} of {{ request.stages.length }}
        </span>
        <span class="text-role-caption text-neutral-on-fill/80">{{ progressCaption }}</span>
      </div>
    </div>
  </SectionCard>
</template>
