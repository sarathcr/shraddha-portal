<script setup lang="ts">
import { computed } from 'vue'

export type BadgeTone = 'success' | 'neutral' | 'brand' | 'warning' | 'danger' | 'inverse'
export type BadgeSize = 'sm' | 'md'

const props = withDefaults(
  defineProps<{
    value?: string
    tone?: BadgeTone
    size?: BadgeSize
  }>(),
  { value: '', tone: 'neutral', size: 'md' },
)

// Same pill used for role/committee status across the app. Use instead of PrimeVue Tag.
const TONES: Record<BadgeTone, string> = {
  success: 'bg-green-50 text-green-700',
  neutral: 'bg-neutral-background text-neutral-text-muted',
  brand: 'bg-brand-primary-light text-brand-primary',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  // For badges placed on a brand-primary background
  inverse: 'bg-white/15 text-neutral-surface ring-1 ring-inset ring-white/30',
}

// `sm` keeps table rows compact; `md` matches the role/committee card status pill.
const SIZES: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5',
  md: 'px-2.5 py-1',
}

const badgeClass = computed(() => [TONES[props.tone], SIZES[props.size]])
</script>

<template>
  <span
    class="inline-flex max-w-full items-center rounded-shr-pill font-poppins text-role-caption font-medium break-words"
    :class="badgeClass"
    data-testid="app-badge"
    :data-tone="tone"
  >
    <slot>{{ value }}</slot>
  </span>
</template>
