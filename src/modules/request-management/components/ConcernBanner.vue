<script setup lang="ts">
import { AppAlert, RichTextContent } from '@/shared/components'
import type { ApprovalHistoryDto } from '@/modules/request-management/types/request.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'

/** The open concern on a request: who raised it, when, and why. The slot holds what to do next. */
defineProps<{
  title: string
  concern: ApprovalHistoryDto | null
}>()
</script>

<template>
  <AppAlert tone="warning" :title="title">
    <div class="flex flex-col gap-shr-sm">
      <p v-if="concern" class="text-role-caption text-neutral-text-muted">
        Raised by
        <strong class="text-neutral-text">{{ concern.actorName }}</strong>
        ({{ concern.actorEmail }})
        <template v-if="concern.timestamp"
          >&bull; {{ formatDateTimeIST(concern.timestamp) }}</template
        >
      </p>
      <div
        v-if="concern?.comment"
        class="rounded-shr-8 border border-semantic-warning/30 bg-neutral-surface p-shr-sm text-neutral-text"
        data-testid="concern-banner-reason"
      >
        <span class="mb-shr-xs block font-semibold text-semantic-warning">Concern Reason:</span>
        <RichTextContent :content="concern.comment" />
      </div>
      <p class="text-role-caption text-neutral-text-secondary">
        <slot />
      </p>
    </div>
  </AppAlert>
</template>
