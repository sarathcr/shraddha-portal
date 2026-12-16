<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppAlert, AppButton, AppTextarea, RichTextContent, SectionCard } from '@/shared/components'
import { plainTextToHtml } from '@/modules/request-management/utils/richText'
import type { ApprovalHistoryDto } from '@/modules/request-management/types/request.types'

/**
 * The requester's side of a concern, sized for the side panel of the request screen. It matches
 * the approver's decision panel: the concern, a plain comment box and one right-aligned action.
 */
const props = defineProps<{
  latestConcernHistory: ApprovalHistoryDto | null
  modelValue: string
  resolutionError: string | null
  isSubmitting: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'recontinueFlow'): void
}>()

// The textarea holds plain text; the parent keeps the HTML form that the API stores
const responseText = ref('')
const onInput = (value: string | null | undefined): void => {
  responseText.value = value ?? ''
  emit('update:modelValue', plainTextToHtml(responseText.value))
}
// Cleared by the parent once the flow re-continues
watch(
  () => props.modelValue,
  (html) => {
    if (!html) responseText.value = ''
  },
)
</script>

<template>
  <SectionCard
    data-testid="requester-resolution-panel"
    title="Review Concern"
    description="Respond to the concern, then continue the flow."
  >
    <div
      v-if="latestConcernHistory"
      class="flex min-w-0 flex-col gap-shr-xs break-words"
      data-testid="requester-concern-banner"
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

    <div class="flex flex-col gap-shr-xs">
      <label
        for="requester-response"
        class="font-poppins text-role-label font-semibold text-neutral-text"
      >
        Your response <span class="text-semantic-error">*</span>
      </label>
      <AppTextarea
        id="requester-response"
        :model-value="responseText"
        data-testid="requester-resolution-editor"
        class="w-full font-poppins text-shr-sm"
        rows="4"
        auto-resize
        placeholder="Explain how the concern was addressed..."
        :invalid="!!resolutionError"
        :disabled="isSubmitting"
        :aria-describedby="
          resolutionError ? 'requester-resolution-error' : 'requester-response-hint'
        "
        @update:model-value="onInput"
      />
    </div>

    <AppAlert
      v-if="resolutionError"
      id="requester-resolution-error"
      tone="error"
      :message="resolutionError"
      data-testid="requester-resolution-error"
    />

    <div class="flex flex-col border-t border-neutral-divider pt-shr-md">
      <AppButton
        data-testid="requester-recontinue-btn"
        class="self-end"
        label="Continue"
        :loading="isSubmitting"
        :disabled="isSubmitting"
        @click="emit('recontinueFlow')"
      />
    </div>
  </SectionCard>
</template>
