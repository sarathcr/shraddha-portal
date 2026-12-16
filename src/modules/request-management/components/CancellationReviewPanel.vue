<script setup lang="ts">
import { AppAlert, AppButton, AppTextarea, RichTextContent, SectionCard } from '@/shared/components'
import type { CancellationReviewAction } from '@/modules/request-management/composables/useCancellationReview'
import type {
  CancellationRequest,
  WorkflowAction,
} from '@/modules/request-management/types/request.types'

/** The requester's side of a cancellation: what the approver asked, and the answer to it. */
defineProps<{
  cancellation: CancellationRequest
  availableActions: WorkflowAction[]
  /** Plain text */
  comment: string
  commentError: string | null
  /** The action being sent, if any */
  submitting: CancellationReviewAction | null
}>()

const emit = defineEmits<{
  (e: 'update:comment', value: string): void
  (e: 'review', action: CancellationReviewAction): void
}>()
</script>

<template>
  <SectionCard
    data-testid="cancellation-review-panel"
    title="Review Cancellation Request"
    description="Approve to cancel the request, or reject to continue the approval flow."
  >
    <div class="flex min-w-0 flex-col gap-shr-xs break-words">
      <div class="flex flex-wrap gap-x-1 text-role-label text-neutral-text">
        <span class="font-semibold">Cancellation requested by :</span>
        <span class="">{{ cancellation.requestedByName }}</span>
      </div>

      <!-- A short reason sits beside its label; a long or formatted one wraps below it -->
      <div class="flex flex-wrap gap-x-1 text-role-label text-neutral-text">
        <span class="font-semibold">Cancellation reason :</span>
        <RichTextContent
          :content="cancellation.reason"
          class="min-w-0"
          data-testid="cancellation-review-reason"
        />
      </div>
    </div>

    <div class="flex flex-col gap-shr-xs">
      <label for="cancellation-comment" class="text-role-label font-semibold text-neutral-text">
        Your comment <span class="text-semantic-error">*</span>
      </label>
      <AppTextarea
        id="cancellation-comment"
        :model-value="comment"
        data-testid="cancellation-comment-editor"
        class="w-full font-poppins text-shr-sm"
        rows="4"
        auto-resize
        placeholder="Explain your decision..."
        :invalid="!!commentError"
        :disabled="!!submitting"
        :aria-describedby="commentError ? 'cancellation-comment-error' : undefined"
        @update:model-value="emit('update:comment', $event ?? '')"
      />
    </div>

    <AppAlert
      v-if="commentError"
      id="cancellation-comment-error"
      tone="error"
      :message="commentError"
      data-testid="cancellation-validation-error"
    />

    <!-- Wraps on the panel's own width, so a narrow column stacks the buttons at any viewport -->
    <div class="flex flex-wrap gap-shr-sm border-t border-neutral-divider pt-shr-md">
      <AppButton
        v-if="availableActions.includes('ApproveCancellation')"
        data-testid="approve-cancellation-btn"
        class="flex-1 basis-32"
        label="Approve"
        :loading="submitting === 'ApproveCancellation'"
        :disabled="!!submitting"
        @click="emit('review', 'ApproveCancellation')"
      />
      <AppButton
        v-if="availableActions.includes('RejectCancellation')"
        data-testid="reject-cancellation-btn"
        class="flex-1 basis-32"
        label="Reject"
        variant="secondary"
        :loading="submitting === 'RejectCancellation'"
        :disabled="!!submitting"
        @click="emit('review', 'RejectCancellation')"
      />
    </div>
  </SectionCard>
</template>
