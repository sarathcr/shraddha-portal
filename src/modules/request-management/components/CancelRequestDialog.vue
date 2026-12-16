<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppButton, AppDialog, AppTextarea } from '@/shared/components'
import { plainTextToHtml } from '@/modules/request-management/utils/richText'

/**
 * Collects the reason for cancelling, apart from the approval comment. Sending from here is the
 * confirmation; whether the request is cancelled at once or sent to the requester is up to the API.
 */
const props = defineProps<{
  visible: boolean
  isSubmitting: boolean
  /** Dialog header; "Cancel Request" unless a request kind words it otherwise */
  title?: string
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'send', messageHtml: string): void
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
  reasonError.value = html ? null : 'A cancellation reason is required'
  if (html) emit('send', html)
}
</script>

<template>
  <AppDialog
    :visible="visible"
    :header="title || 'Cancel Request'"
    modal
    :draggable="false"
    :closable="!isSubmitting"
    :style="{ width: 'min(32rem, calc(100vw - 2rem))' }"
    data-testid="cancel-request-dialog"
    @update:visible="(open: boolean) => (open ? emit('update:visible', true) : close())"
  >
    <div class="flex flex-col gap-shr-lg font-poppins">
      <div class="flex flex-col gap-shr-xs">
        <label for="cancel-dialog-reason" class="text-role-label font-medium text-neutral-text">
          Reason <span class="text-semantic-error">*</span>
        </label>
        <AppTextarea
          id="cancel-dialog-reason"
          v-model="reasonText"
          data-testid="cancel-reason-input"
          class="w-full text-shr-sm"
          rows="5"
          auto-resize
          :invalid="!!reasonError"
          :disabled="isSubmitting"
          :aria-describedby="reasonError ? 'cancel-dialog-reason-error' : undefined"
          @update:model-value="reasonError = null"
        />
        <small
          v-if="reasonError"
          id="cancel-dialog-reason-error"
          class="text-role-caption text-semantic-error"
          data-testid="cancel-reason-error"
        >
          {{ reasonError }}
        </small>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-shr-sm">
        <AppButton
          data-testid="cancel-dialog-keep-btn"
          label="Cancel"
          variant="secondary"
          :disabled="isSubmitting"
          @click="close"
        />
        <AppButton
          data-testid="cancel-dialog-send-btn"
          label="Submit"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          @click="onSend"
        />
      </div>
    </template>
  </AppDialog>
</template>
