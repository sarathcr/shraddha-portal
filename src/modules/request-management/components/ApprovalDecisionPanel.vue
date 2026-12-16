<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ActionMenu,
  AppAlert,
  AppButton,
  AppTextarea,
  RichTextContent,
  SectionCard,
} from '@/shared/components'
import CancelRequestDialog from './CancelRequestDialog.vue'
import RaiseConcernDialog from './RaiseConcernDialog.vue'
import { plainTextToHtml } from '@/modules/request-management/utils/richText'
import type {
  ApprovalHistoryDto,
  ApprovalStageDto,
  WorkflowAction,
} from '@/modules/request-management/types/request.types'

export interface ConcernTargetOption {
  sequence: number
  isRequester?: boolean
  title: string
  approverName: string
  approverEmail: string
  label: string
}

const props = defineProps<{
  comment: string
  commentError: string | null
  isConcernMode: boolean
  latestConcernHistory: ApprovalHistoryDto | null
  concernAssigneeOptions: ConcernTargetOption[]
  selectedConcernTarget: ConcernTargetOption | null
  isSubmitting: boolean
  availableActions: WorkflowAction[]
  /** The stage this approver is acting on, shown as context in the header */
  activeStage?: ApprovalStageDto | null
  totalStages?: number
  /**
   * Wording for a request kind, e.g. a Fund Transfer: `approve` relabels Approve, and `reject`
   * shows Cancel as a button with that label (out of the menu) and titles its reason dialog.
   */
  labels?: { approve?: string; reject?: string }
}>()

const can = computed(() => ({
  approve: props.availableActions.includes('Approve'),
  cancel: props.availableActions.includes('Cancel'),
  raiseConcern: props.availableActions.includes('RaiseConcern'),
  resolveConcern: props.availableActions.includes('ResolveConcern'),
}))

// Only Approve may go without a comment (no hint shown); every other action needs a reason
const commentHint = computed((): string => (can.value.approve ? '' : 'Required for this action.'))

const emit = defineEmits<{
  (e: 'update:comment', value: string): void
  (e: 'update:selectedConcernTarget', value: ConcernTargetOption | null): void
  (e: 'approve'): void
  (e: 'cancelWorkflow', messageHtml: string): void
  (e: 'raiseConcern', messageHtml: string): void
  (e: 'recontinueFlow'): void
}>()

// The textarea holds plain text; the parent keeps the HTML form that the API stores
const commentText = ref('')
const onCommentInput = (value: string | null | undefined): void => {
  commentText.value = value ?? ''
  emit('update:comment', plainTextToHtml(commentText.value))
}
// Cleared by the parent once an action succeeds
watch(
  () => props.comment,
  (html) => {
    if (!html) commentText.value = ''
  },
)

// Raising a concern has its own recipient and reason, so it happens in a dialog
const concernDialogOpen = ref(false)
const onSendConcern = (messageHtml: string): void => emit('raiseConcern', messageHtml)
// Cancelling needs its own reason too, so it also happens in a dialog
const cancelDialogOpen = ref(false)
const onSendCancel = (messageHtml: string): void => emit('cancelWorkflow', messageHtml)
// Each response brings a new list of actions, so a dialog left over from before it closes
watch(
  () => props.availableActions,
  () => {
    concernDialogOpen.value = false
    cancelDialogOpen.value = false
  },
)

const hasNoRecipient = computed(
  (): boolean =>
    !props.isConcernMode && can.value.raiseConcern && props.concernAssigneeOptions.length === 0,
)

// The less common decisions sit in the card's menu; the Review Concern card only continues the flow
const menuItems = computed(() => {
  if (props.isConcernMode) return []
  const raise = {
    label: 'Raise Concern',
    icon: 'pi pi-replay',
    disabled: props.isSubmitting || props.concernAssigneeOptions.length === 0,
    command: () => {
      concernDialogOpen.value = true
    },
  }
  // A Fund Transfer calls cancelling "Reject Transfer"; it opens the same reason dialog
  const cancel = {
    label: props.labels?.reject ?? 'Cancel Request',
    icon: 'pi pi-times',
    disabled: props.isSubmitting,
    command: () => {
      cancelDialogOpen.value = true
    },
  }
  return [...(can.value.raiseConcern ? [raise] : []), ...(can.value.cancel ? [cancel] : [])]
})

const showsApprove = computed((): boolean => !props.isConcernMode && can.value.approve)
const hasFooter = computed(
  (): boolean => can.value.resolveConcern || showsApprove.value || hasNoRecipient.value,
)
</script>

<template>
  <SectionCard
    data-testid="approval-decision-panel"
    :tone="isConcernMode ? 'neutral' : 'brand'"
    :title="isConcernMode ? 'Review Concern' : 'Approver Decision'"
  >
    <template v-if="menuItems.length" #actions>
      <ActionMenu :items="menuItems" title="More decision actions" data-testid="decision-menu" />
    </template>

    <!-- What the concern was about, so the response has its context -->
    <div
      v-if="isConcernMode && latestConcernHistory"
      class="flex min-w-0 flex-col gap-shr-xs break-words"
      data-testid="concern-notification-banner"
    >
      <div class="flex flex-wrap gap-x-1 text-role-label text-neutral-text">
        <span class="font-semibold">Concern Raised By :</span>
        <span>{{ latestConcernHistory.actorName }}</span>
      </div>

      <!-- A short reason sits beside its label; a long or formatted one wraps below it -->
      <div
        v-if="latestConcernHistory.comment"
        class="flex flex-wrap gap-x-1 text-role-label text-neutral-text"
      >
        <span class="font-semibold">Concern Reason :</span>
        <RichTextContent
          :content="latestConcernHistory.comment"
          class="min-w-0"
          data-testid="concern-reason"
        />
      </div>
    </div>

    <!-- Comment -->
    <div class="flex flex-col gap-shr-xs">
      <label
        for="approver-comment"
        class="font-poppins text-role-label font-semibold text-neutral-text"
      >
        {{ isConcernMode ? 'Your response' : 'Comment' }}
        <span v-if="isConcernMode" class="text-semantic-error">*</span>
      </label>
      <AppTextarea
        id="approver-comment"
        :model-value="commentText"
        data-testid="approver-message-editor"
        class="w-full font-poppins text-shr-sm"
        rows="4"
        auto-resize
        :invalid="!!commentError"
        :disabled="isSubmitting"
        :aria-describedby="
          commentError
            ? 'decision-comment-error'
            : isConcernMode || !commentHint
              ? undefined
              : 'decision-comment-hint'
        "
        @update:model-value="onCommentInput"
      />
      <p
        v-if="!isConcernMode && !commentError && commentHint"
        class="font-poppins text-role-caption text-neutral-text-muted"
        id="decision-comment-hint"
        data-testid="decision-comment-hint"
      >
        {{ commentHint }}
      </p>
    </div>

    <!-- Validation Alert -->
    <AppAlert
      v-if="commentError"
      tone="error"
      id="decision-comment-error"
      :message="commentError"
      data-testid="decision-validation-error"
    />

    <!-- Approve and Continue fit their labels, at the right -->
    <div
      v-if="hasFooter"
      class="flex flex-col gap-shr-sm border-t border-neutral-divider pt-shr-md"
    >
      <div v-if="showsApprove" class="flex flex-wrap justify-end gap-shr-sm">
        <AppButton
          v-if="showsApprove"
          data-testid="approve-request-btn"
          :label="labels?.approve ?? 'Approve'"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          @click="emit('approve')"
        />
      </div>

      <AppButton
        v-if="can.resolveConcern"
        data-testid="recontinue-flow-btn"
        class="self-end"
        label="Continue"
        :loading="isSubmitting"
        :disabled="isSubmitting"
        @click="emit('recontinueFlow')"
      />

      <p
        v-if="hasNoRecipient"
        data-testid="no-other-stages-hint"
        class="font-poppins text-role-caption text-neutral-text-muted"
      >
        No other stage in this flow to send a concern to.
      </p>
    </div>

    <CancelRequestDialog
      v-if="can.cancel"
      v-model:visible="cancelDialogOpen"
      :is-submitting="isSubmitting"
      :title="labels?.reject"
      @send="onSendCancel"
    />

    <RaiseConcernDialog
      v-if="can.raiseConcern"
      v-model:visible="concernDialogOpen"
      :options="concernAssigneeOptions"
      :selected-target="selectedConcernTarget"
      :is-submitting="isSubmitting"
      @update:selected-target="emit('update:selectedConcernTarget', $event)"
      @send="onSendConcern"
    />
  </SectionCard>
</template>
