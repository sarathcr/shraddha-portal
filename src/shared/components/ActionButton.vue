<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    icon: string
    title?: string
    variant?: 'default' | 'danger' | 'info' | 'success'
    disabled?: boolean
  }>(),
  {
    variant: 'default',
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'danger':
      return 'text-neutral-text-muted hover:text-semantic-error hover:bg-semantic-error-light'
    case 'success':
      return 'text-neutral-text-muted hover:text-semantic-success hover:bg-semantic-success-light'
    case 'info':
    case 'default':
    default:
      return 'text-neutral-text-muted hover:text-brand-primary hover:bg-brand-primary-light'
  }
})
</script>

<template>
  <button
    type="button"
    :title="props.title"
    :aria-label="props.title"
    :disabled="props.disabled"
    class="size-8 rounded-lg flex items-center justify-center active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    :class="variantClasses"
    @click="(e) => emit('click', e)"
  >
    <i :class="props.icon" class="text-shr-xs"></i>
  </button>
</template>
