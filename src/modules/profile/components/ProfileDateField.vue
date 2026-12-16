<script setup lang="ts">
import { computed } from 'vue'
import { AppDatePicker } from '@/shared/components'

const props = defineProps<{
  modelValue: Date | null
  inputId: string
  label: string
  placeholder: string
  maxDate: Date
  required?: boolean
  error?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: Date | null): void
}>()

const errorId = computed(() => `${props.inputId}-error`)
const inputAttributes = computed(() => ({
  pcInputText: {
    root: {
      'aria-invalid': !!props.error,
      'aria-required': props.required || undefined,
      'aria-describedby': props.error ? errorId.value : undefined,
    },
  },
}))
</script>

<template>
  <div class="flex flex-col gap-shr-xs">
    <label :for="inputId" class="text-role-label font-medium text-neutral-text">
      {{ label }} <span v-if="required" class="text-semantic-error" aria-hidden="true">*</span>
    </label>
    <AppDatePicker
      :inputId="inputId"
      :modelValue="modelValue"
      @update:modelValue="emit('update:modelValue', ($event as Date | null) ?? null)"
      inputClass="text-role-body"
      showIcon
      fluid
      iconDisplay="input"
      dateFormat="M dd, yy"
      :maxDate="maxDate"
      :placeholder="placeholder"
      :invalid="!!error"
      :pt="inputAttributes"
      class="w-full"
    />
    <small v-if="error" :id="errorId" class="text-role-caption text-semantic-error">
      {{ error }}
    </small>
  </div>
</template>
