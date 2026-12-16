<script setup lang="ts">
import { computed, useSlots } from 'vue'
import Button from 'primevue/button'

const props = withDefaults(
  defineProps<{
    label?: string
    icon?: string
    variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'ghost'
    /** Outline style for the colored variants (primary, danger, success, warning) */
    outlined?: boolean
    size?: 'small' | 'normal' | 'large'
    disabled?: boolean
    loading?: boolean
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    variant: 'primary',
    outlined: false,
    size: 'normal',
    disabled: false,
    loading: false,
    type: 'button',
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

// Outline style: tinted border and text on a transparent fill, tinted fill on hover
const OUTLINED_CLASSES: Record<string, string> = {
  primary:
    '!bg-transparent hover:!bg-brand-primary-light !border !border-brand-primary/40 !text-brand-primary',
  danger:
    '!bg-transparent hover:!bg-semantic-error/10 !border !border-semantic-error/40 !text-semantic-error',
  success:
    '!bg-transparent hover:!bg-semantic-success/10 !border !border-semantic-success/40 !text-semantic-success',
  warning:
    '!bg-transparent hover:!bg-semantic-warning/10 !border !border-semantic-warning/40 !text-semantic-warning',
}

const variantClasses = computed(() => {
  if (props.outlined && OUTLINED_CLASSES[props.variant]) return OUTLINED_CLASSES[props.variant]
  switch (props.variant) {
    case 'secondary':
      return '!bg-neutral-surface hover:!bg-neutral-background !border !border-neutral-border !text-neutral-text-secondary !shadow-xs'
    case 'danger':
      return '!bg-semantic-error hover:!bg-semantic-error/90 !border-0 !text-neutral-on-fill !shadow-xs'
    case 'success':
      return '!bg-semantic-success hover:!bg-semantic-success/90 !border-0 !text-neutral-on-fill !shadow-xs'
    case 'warning':
      return '!bg-semantic-warning hover:!bg-semantic-warning/90 !border-0 !text-neutral-on-fill !shadow-xs'
    case 'ghost':
      return '!bg-transparent hover:!bg-neutral-background !border-0 !text-neutral-text-secondary'
    case 'primary':
    default:
      return '!bg-brand-primary hover:!bg-brand-primary-hover !border-0 !text-neutral-on-fill !shadow-xs'
  }
})

const slots = useSlots()
const isIconOnly = computed(() => Boolean(props.icon && !props.label && !slots.default))

// Sizes keep one proportion: small is ~80% of normal's height with ~75% of its padding and gap.
// Icon-only buttons are square at every size.
const sizeClasses = computed(() => {
  switch (props.size) {
    case 'small':
      return [
        'app-button--small !h-8 !gap-1.5 !text-xs !rounded-lg',
        isIconOnly.value ? '!w-8 !px-0' : '!px-3 !py-1',
      ]
    case 'large':
      return [
        '!h-11 !gap-2 text-shr-sm sm:text-shr-md !rounded-xl',
        isIconOnly.value ? '!w-11 !px-0' : '!px-5 !py-2.5',
      ]
    case 'normal':
    default:
      return [
        '!h-9 sm:!h-10 !gap-2 text-shr-xs sm:text-shr-sm !rounded-xl',
        isIconOnly.value ? '!w-9 sm:!w-10 !px-0' : '!px-4 !py-2',
      ]
  }
})
</script>

<template>
  <Button
    :label="props.label"
    :icon="props.icon"
    :disabled="props.disabled || props.loading"
    :loading="props.loading"
    :type="props.type"
    :style="props.size === 'small' ? 'border-radius: 8px !important' : undefined"
    :class="[
      '!inline-flex !items-center !justify-center font-poppins !font-semibold active:scale-95 transition-all duration-150 cursor-pointer shadow-xs',
      variantClasses,
      sizeClasses,
    ]"
    @click="(e) => emit('click', e)"
  >
    <slot />
  </Button>
</template>

<style scoped>
:global(.p-button.app-button--small .p-button-label),
:global(.p-button.app-button--small .p-button-icon) {
  font-size: 0.75rem !important;
}

:global(.p-button.app-button--small) {
  border-radius: 8px !important;
}
</style>
