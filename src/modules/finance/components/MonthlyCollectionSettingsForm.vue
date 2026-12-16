<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppButton, AppFloatLabel, AppInputText } from '@/shared/components'
import { formatDate } from '@/shared/utils/dateUtils'
import type { CollectionSettingsDto } from '../types/fundCollection.types'

/**
 * The monthly collection amount per member. The field is disabled unless the committee is
 * upcoming (`settings.editable`) and the user may update; Save shows only with the permission.
 */
const props = defineProps<{
  settings: CollectionSettingsDto
  /** Settings update permission */
  canUpdate: boolean
  saving?: boolean
}>()

const emit = defineEmits<{ (e: 'save', amount: number): void }>()

const amount = ref('')
const error = ref('')

watch(
  () => props.settings,
  (settings) => {
    const value = settings.monthlyAmountPerMember
    amount.value = value === null ? '' : String(value)
    error.value = ''
  },
  { immediate: true },
)

/** API field errors land under the field */
const setFieldError = (message: string): void => {
  error.value = message
}
defineExpose({ setFieldError })

const save = (): void => {
  const text = amount.value.trim()
  if (!text || !(Number(text) > 0)) error.value = 'Enter an amount greater than 0.'
  else if (!/^\d+(\.\d{1,2})?$/.test(text)) error.value = 'Use at most 2 decimals.'
  else {
    error.value = ''
    emit('save', Number(text))
  }
}
</script>

<template>
  <form class="flex flex-col gap-shr-md font-poppins" @submit.prevent="save">
    <div class="max-w-sm">
      <AppFloatLabel variant="on">
        <AppInputText
          id="monthlyAmountPerMember"
          v-model="amount"
          type="number"
          min="0"
          step="0.01"
          class="w-full"
          :disabled="!settings.editable || !canUpdate"
          :invalid="Boolean(error)"
          data-testid="monthly-amount"
        />
        <label for="monthlyAmountPerMember">Monthly collection amount per member (₹)</label>
      </AppFloatLabel>
      <small v-if="error" class="text-semantic-error" data-testid="monthly-amount-error">
        {{ error }}
      </small>
    </div>
    <div class="flex flex-wrap items-center gap-shr-md">
      <AppButton
        v-if="canUpdate"
        :disabled="!settings.editable"
        type="submit"
        label="Save"
        icon="pi pi-check"
        variant="primary"
        :loading="saving"
        data-testid="save-settings"
      />
      <span
        v-if="settings.updatedOn"
        class="text-role-caption text-neutral-text-muted"
        data-testid="settings-updated"
      >
        Last updated {{ formatDate(settings.updatedOn) }} by {{ settings.updatedByName ?? '—' }}
      </span>
    </div>
  </form>
</template>
