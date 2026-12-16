<script setup lang="ts">
import InputText from 'primevue/inputtext'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue?: string | null
  disabled?: boolean
  placeholder?: string
  size?: 'small' | 'large'
  invalid?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null | undefined): void
}>()
</script>

<template>
  <InputText
    v-bind="$attrs"
    :modelValue="modelValue"
    :disabled="disabled"
    :placeholder="placeholder"
    :size="size"
    :invalid="invalid"
    @update:modelValue="emit('update:modelValue', $event)"
  />
</template>
