<script setup lang="ts">
import Checkbox from 'primevue/checkbox'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue?: boolean | string[]
  inputId?: string
  value?: string
  binary?: boolean
  disabled?: boolean
  invalid?: boolean
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean | string[]): void
}>()
</script>

<template>
  <Checkbox
    v-bind="$attrs"
    class="app-checkbox"
    :class="{ 'app-checkbox-disabled': disabled }"
    :modelValue="modelValue"
    :inputId="inputId"
    :value="value"
    :binary="binary"
    :disabled="disabled"
    :invalid="invalid"
    @update:modelValue="emit('update:modelValue', $event)"
  />
</template>

<style scoped>
:global(.app-checkbox .p-checkbox-box) {
  border-color: var(--color-neutral-border) !important;
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    box-shadow 120ms ease;
}

:global(.app-checkbox[data-p-checked='true'] .p-checkbox-box),
:global(.app-checkbox.p-checkbox-checked .p-checkbox-box) {
  border-color: var(--color-brand-primary) !important;
  background-color: var(--color-brand-primary) !important;
}

:global(.app-checkbox[data-p-checked='true']:hover .p-checkbox-box),
:global(.app-checkbox.p-checkbox-checked:hover .p-checkbox-box) {
  border-color: var(--color-brand-primary) !important;
  background-color: var(--color-brand-primary) !important;
}

/* Disabled (e.g. no edit permission): show it cannot be clicked. PrimeVue turns pointer
   events off on disabled controls, which also hides the cursor, so hover is turned back on;
   the input stays disabled, so clicks still do nothing. */
:global(.app-checkbox.p-disabled),
:global(.app-checkbox.p-disabled *) {
  pointer-events: auto !important;
  cursor: not-allowed !important;
}

:global(.app-checkbox:focus-within .p-checkbox-box) {
  outline: 2px solid color-mix(in srgb, var(--color-brand-primary) 28%, transparent);
  outline-offset: 2px;
}

:global(.app-checkbox.p-disabled),
:global(.app-checkbox[data-p-disabled='true']),
:global(.app-checkbox-disabled) {
  cursor: not-allowed !important;
}

:global(.app-checkbox.p-disabled *),
:global(.app-checkbox[data-p-disabled='true'] *),
:global(.app-checkbox-disabled *) {
  cursor: not-allowed !important;
}

:global(.app-checkbox-disabled .p-checkbox-box:hover),
:global(.app-checkbox-disabled .p-checkbox-input),
:global(.app-checkbox-disabled input) {
  cursor: not-allowed !important;
}

:global(.app-checkbox.p-disabled .p-checkbox-box),
:global(.app-checkbox[data-p-disabled='true'] .p-checkbox-box) {
  border-color: var(--color-neutral-border) !important;
  background-color: #f3f4f6 !important;
}

:global(.app-checkbox.p-disabled[data-p-checked='true'] .p-checkbox-box),
:global(.app-checkbox.p-disabled.p-checkbox-checked .p-checkbox-box),
:global(.app-checkbox[data-p-disabled='true'][data-p-checked='true'] .p-checkbox-box) {
  border-color: #8793c3 !important;
  background-color: #8793c3 !important;
}

:global(.app-checkbox.p-disabled .p-checkbox-icon),
:global(.app-checkbox[data-p-disabled='true'] .p-checkbox-icon) {
  color: #fff !important;
}
</style>
