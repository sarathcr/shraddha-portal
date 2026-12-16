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
