<script setup lang="ts">
import Textarea from 'primevue/textarea'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue?: string | null
  rows?: number | string
  cols?: number | string
  autoResize?: boolean
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null | undefined): void
}>()
</script>

<template>
  <Textarea
    v-bind="$attrs"
    :modelValue="modelValue"
    :rows="rows"
    :cols="cols"
    :autoResize="autoResize"
    :disabled="disabled"
    :invalid="invalid"
    :placeholder="placeholder"
    @update:modelValue="emit('update:modelValue', $event)"
  />
</template>
