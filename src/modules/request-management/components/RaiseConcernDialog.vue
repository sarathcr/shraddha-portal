<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppAlert, AppButton, AppDialog, AppSelect, AppTextarea } from '@/shared/components'
import { plainTextToHtml } from '@/modules/request-management/utils/richText'
import type { ConcernTargetOption } from './ApprovalDecisionPanel.vue'

/**
 * Collects who a concern goes to and why, apart from the approval comment, and sends both
 * together. Validation happens here so errors show next to the fields they are about.
 */
const props = defineProps<{
  visible: boolean
  options: ConcernTargetOption[]
  selectedTarget: ConcernTargetOption | null
  isSubmitting: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'update:selectedTarget', value: ConcernTargetOption | null): void
  (e: 'send', messageHtml: string): void
}>()

const reasonText = ref('')
const reasonError = ref<string | null>(null)
const targetError = ref<string | null>(null)

// Each opening starts clean
watch(
  () => props.visible,
  (open) => {
    if (!open) return
    reasonText.value = ''
    reasonError.value = null
    targetError.value = null
  },
)

const close = (): void => {
  if (!props.isSubmitting) emit('update:visible', false)
}

const onSelectTarget = (target: unknown): void => {
  targetError.value = null
  emit('update:selectedTarget', (target as ConcernTargetOption) ?? null)
}

const onSend = (): void => {
  const html = plainTextToHtml(reasonText.value)
  reasonError.value = html ? null : 'A concern reason is required'
  targetError.value =
    props.selectedTarget || props.options.length === 0 ? null : 'Select who should receive this'
  if (reasonError.value || targetError.value) return
  emit('send', html)
}
</script>

<template>
  <AppDialog
    :visible="visible"
    header="Raise a Concern"
    modal
    :draggable="false"
    :closable="!isSubmitting"
    :style="{ width: 'min(32rem, calc(100vw - 2rem))' }"
    data-testid="raise-concern-dialog"
    @update:visible="(open: boolean) => (open ? emit('update:visible', true) : close())"
  >
    <div class="flex flex-col gap-shr-lg font-poppins">
      <p class="text-role-label text-neutral-text-secondary">
        The request is sent back to the person you choose, with your reason. It continues once they
        respond.
      </p>

      <div v-if="options.length" class="flex flex-col gap-shr-xs">
        <label for="concern-dialog-target" class="text-role-label font-medium text-neutral-text">
          Send to <span class="text-semantic-error">*</span>
        </label>
        <AppSelect
          input-id="concern-dialog-target"
          :model-value="selectedTarget"
          :options="options"
          option-label="label"
          class="w-full"
          data-testid="concern-target-select"
          :invalid="!!targetError"
          :disabled="isSubmitting"
          @update:model-value="onSelectTarget"
        >
          <template #value="slotProps">
            <span
              v-if="(slotProps as any).value"
              class="block truncate text-role-label text-neutral-text"
            >
              {{ (slotProps as any).value.label }}
            </span>
            <span v-else class="text-role-label text-neutral-text-muted"
              >Select a recipient...</span
            >
          </template>
          <template #option="slotProps">
            <div class="flex flex-col py-shr-xs">
              <span class="text-role-label font-semibold text-neutral-text">
                {{ (slotProps as any).option.approverName }}
              </span>
              <span class="text-role-caption text-neutral-text-muted">
                {{ (slotProps as any).option.approverEmail }} &bull;
                {{
                  (slotProps as any).option.isRequester
                    ? 'Requester (Original Submitter)'
                    : `${(slotProps as any).option.title} (Stage ${(slotProps as any).option.sequence})`
                }}
              </span>
            </div>
          </template>
        </AppSelect>
        <small
          v-if="targetError"
          class="text-role-caption text-semantic-error"
          data-testid="concern-target-error"
        >
          {{ targetError }}
        </small>
      </div>

      <div class="flex flex-col gap-shr-xs">
        <label for="concern-dialog-reason" class="text-role-label font-medium text-neutral-text">
          Comment <span class="text-semantic-error">*</span>
        </label>
        <AppTextarea
          id="concern-dialog-reason"
          v-model="reasonText"
          data-testid="concern-reason-input"
          class="w-full text-shr-sm"
          rows="5"
          auto-resize
          placeholder="What needs to be clarified or fixed?"
          :invalid="!!reasonError"
          :disabled="isSubmitting"
          @update:model-value="reasonError = null"
        />
        <small
          v-if="reasonError"
          class="text-role-caption text-semantic-error"
          data-testid="concern-reason-error"
        >
          {{ reasonError }}
        </small>
      </div>

      <AppAlert
        v-if="options.length === 0"
        tone="warning"
        message="There is no other stage in this flow to send a concern to."
      />
    </div>

    <template #footer>
      <div class="flex justify-end gap-shr-sm">
        <AppButton
          data-testid="concern-dialog-cancel-btn"
          label="Cancel"
          variant="secondary"
          :disabled="isSubmitting"
          @click="close"
        />
        <AppButton
          data-testid="concern-dialog-send-btn"
          label="Submit"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          @click="onSend"
        />
      </div>
    </template>
  </AppDialog>
</template>
