<script setup lang="ts">
import Editor from 'primevue/editor'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue?: string
  placeholder?: string
  readonly?: boolean
  editorStyle?: unknown
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'textChange', event: unknown): void
}>()
</script>

<template>
  <Editor
    v-bind="$attrs"
    :modelValue="modelValue"
    :placeholder="placeholder"
    :readonly="readonly"
    :editorStyle="editorStyle"
    @update:modelValue="emit('update:modelValue', $event)"
    @textChange="emit('textChange', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Editor>
</template>
