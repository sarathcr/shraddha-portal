<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppButton, AppDialog, AppTextarea } from '@/shared/components'
import { plainTextToHtml } from '@/modules/request-management/utils/richText'
import type { ApprovalStageDto } from '@/modules/request-management/types/request.types'

/** Collects the reason for revoking an approval. Sending from here is the confirmation. */
const props = defineProps<{
  visible: boolean
  /** The stage that returns to review */
  stage: ApprovalStageDto
  isSubmitting: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'send', reasonHtml: string): void
}>()

const reasonText = ref('')
const reasonError = ref<string | null>(null)

// Each opening starts clean
watch(
  () => props.visible,
  (open) => {
    if (!open) return
    reasonText.value = ''
    reasonError.value = null
  },
)

const close = (): void => {
  if (!props.isSubmitting) emit('update:visible', false)
}

const onSend = (): void => {
  const html = plainTextToHtml(reasonText.value)
  reasonError.value = html ? null : 'A revocation reason is required'
  if (html) emit('send', html)
}
</script>

<template>
  <AppDialog
    :visible="visible"
    header="Revoke Approval"
    modal
    :draggable="false"
    :closable="!isSubmitting"
    :style="{ width: 'min(32rem, calc(100vw - 2rem))' }"
    data-testid="revoke-approval-dialog"
    @update:visible="(open: boolean) => (open ? emit('update:visible', true) : close())"
  >
    <div class="flex flex-col gap-shr-lg font-poppins">
      <p class="text-role-label text-neutral-text-secondary">
        Returns Stage {{ stage.sequence }} ({{ stage.title }}) to active review.
      </p>

      <div class="flex flex-col gap-shr-xs">
        <label for="revoke-dialog-reason" class="text-role-label font-medium text-neutral-text">
          Revocation reason <span class="text-semantic-error">*</span>
        </label>
        <AppTextarea
          id="revoke-dialog-reason"
          v-model="reasonText"
          data-testid="revoke-reason-editor"
          class="w-full text-shr-sm"
          rows="5"
          auto-resize
          placeholder="Why does this approval need to be revisited?"
          :invalid="!!reasonError"
          :disabled="isSubmitting"
          :aria-describedby="reasonError ? 'revoke-dialog-reason-error' : undefined"
          @update:model-value="reasonError = null"
        />
        <small
          v-if="reasonError"
          id="revoke-dialog-reason-error"
          class="text-role-caption text-semantic-error"
          data-testid="revoke-validation-error"
        >
          {{ reasonError }}
        </small>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-shr-sm">
        <AppButton
          data-testid="cancel-revoke-btn"
          label="Cancel"
          variant="secondary"
          :disabled="isSubmitting"
          @click="close"
        />
        <AppButton
          data-testid="confirm-revoke-btn"
          label="Submit"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          @click="onSend"
        />
      </div>
    </template>
  </AppDialog>
</template>
