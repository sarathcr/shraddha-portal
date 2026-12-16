<script setup lang="ts">
import { computed } from 'vue'

export type AlertTone = 'info' | 'success' | 'warning' | 'error'

/** Inline status message. One component, so every warning or error card looks the same. */
const props = withDefaults(
  defineProps<{
    tone?: AlertTone
    title?: string
    /** Message text; use the default slot for richer content */
    message?: string
    /** Overrides the tone's default PrimeIcons class */
    icon?: string
  }>(),
  { tone: 'info', title: undefined, message: undefined, icon: undefined },
)

const TONES: Record<AlertTone, { surface: string; accent: string; icon: string }> = {
  info: {
    surface: 'border-brand-primary/30 bg-brand-primary-light',
    accent: 'text-brand-primary',
    icon: 'pi pi-info-circle',
  },
  success: {
    surface: 'border-semantic-success/30 bg-semantic-success-light',
    accent: 'text-semantic-success',
    icon: 'pi pi-check-circle',
  },
  warning: {
    surface: 'border-semantic-warning/30 bg-semantic-warning-light',
    accent: 'text-semantic-warning',
    icon: 'pi pi-exclamation-triangle',
  },
  error: {
    surface: 'border-semantic-error/30 bg-semantic-error-light',
    accent: 'text-semantic-error',
    icon: 'pi pi-exclamation-circle',
  },
}

const tone = computed(() => TONES[props.tone])
// Errors and warnings interrupt assistive technology; info and success are announced politely
const role = computed(() =>
  props.tone === 'error' || props.tone === 'warning' ? 'alert' : 'status',
)
</script>

<template>
  <div
    class="app-alert flex items-start gap-shr-sm rounded-shr-8 border p-shr-md font-poppins"
    :class="[tone.surface, `app-alert--${props.tone}`]"
    :role="role"
  >
    <i
      :class="[props.icon ?? tone.icon, tone.accent]"
      class="mt-0.5 shrink-0 text-shr-sm"
      aria-hidden="true"
      data-testid="app-alert-icon"
    ></i>
    <div class="flex min-w-0 flex-1 flex-col gap-shr-xs">
      <p
        v-if="title"
        class="text-role-label font-semibold"
        :class="tone.accent"
        data-testid="app-alert-title"
      >
        {{ title }}
      </p>
      <div
        v-if="message || $slots.default"
        class="text-role-label"
        :class="title ? 'text-neutral-text' : tone.accent"
        data-testid="app-alert-message"
      >
        <slot>{{ message }}</slot>
      </div>
      <div v-if="$slots.actions" class="mt-shr-xs flex flex-wrap gap-shr-sm">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>
