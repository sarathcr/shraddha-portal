<script setup lang="ts">
import MultiSelect from 'primevue/multiselect'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue?: unknown
  options?: unknown[]
  optionLabel?: string | ((option: unknown) => string)
  optionValue?: string | ((option: unknown) => unknown)
  placeholder?: string
  disabled?: boolean
  loading?: boolean
  filter?: boolean
  maxSelectedLabels?: number
  selectedItemsLabel?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: unknown): void
  (e: 'change', event: unknown): void
}>()
</script>

<template>
  <MultiSelect
    v-bind="$attrs"
    :modelValue="modelValue"
    :options="options"
    :optionLabel="optionLabel"
    :optionValue="optionValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :loading="loading"
    :filter="filter"
    :maxSelectedLabels="maxSelectedLabels"
    :selectedItemsLabel="selectedItemsLabel"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </MultiSelect>
</template>

<style scoped>
:global(.app-multiselect-checkbox .p-checkbox-box) {
  border-color: var(--color-neutral-border) !important;
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    box-shadow 120ms ease;
}

:global(.app-multiselect-checkbox[data-p-checked='true'] .p-checkbox-box),
:global(.app-multiselect-checkbox.p-checkbox-checked .p-checkbox-box) {
  border-color: var(--color-brand-primary) !important;
  background-color: var(--color-brand-primary) !important;
}

:global(.app-multiselect-checkbox[data-p-checked='true']:hover .p-checkbox-box),
:global(.app-multiselect-checkbox.p-checkbox-checked:hover .p-checkbox-box) {
  border-color: var(--color-brand-primary) !important;
  background-color: var(--color-brand-primary) !important;
}

:global(.app-multiselect-checkbox:focus-within .p-checkbox-box) {
  outline: 2px solid color-mix(in srgb, var(--color-brand-primary) 28%, transparent);
  outline-offset: 2px;
}

:global(.app-multiselect-checkbox[data-p-checked='true'] .p-checkbox-icon),
:global(.app-multiselect-checkbox.p-checkbox-checked .p-checkbox-icon) {
  color: #fff !important;
}
</style>
