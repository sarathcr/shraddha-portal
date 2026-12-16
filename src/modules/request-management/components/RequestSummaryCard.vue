<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, SectionCard } from '@/shared/components'
import RequestLogisticsSummary from './RequestLogisticsSummary.vue'
import { requestStatusTone, statusLabel } from '@/modules/request-management/utils/statusBadge'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'

/** The top of Request Details: title, status, logistics and who the request is with. */
const props = defineProps<{
  request: RequestDto
}>()

// A pending cancellation pauses the flow until the requester responds
const isPaused = computed((): boolean => props.request.cancellation?.status === 'Pending')

// As on Approval Details, no status badge while a stage is active. A concern or a cancellation
// is still shown, since either can leave its stage active.
const showsStatus = computed(
  (): boolean =>
    ['ConcernRaised', 'Cancelled'].includes(props.request.status) ||
    !props.request.stages.some((s) => s.status === 'Active'),
)

const CAPTIONS: Partial<Record<RequestDto['status'], string>> = {
  ConcernRaised: 'Concern Raised',
  Approved: 'Fully Approved',
  Cancelled: 'Terminated',
}
const progressCaption = computed((): string =>
  isPaused.value ? 'Flow Paused' : (CAPTIONS[props.request.status] ?? 'Sequential Review'),
)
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
          data-testid="request-detail-title"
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
            v-if="showsStatus"
            data-testid="request-detail-status"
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
        <span class="text-role-caption text-neutral-on-fill/80">Submitted By</span>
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
