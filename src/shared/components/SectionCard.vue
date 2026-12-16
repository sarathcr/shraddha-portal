<script setup lang="ts">
import { computed } from 'vue'

export type SectionCardTone = 'neutral' | 'brand' | 'warning' | 'error'

/** One card for page sections. Untitled cards are a plain surface; titled ones get a header row. */
const props = withDefaults(
  defineProps<{
    title?: string
    /** One line under the title in the header */
    description?: string
    /** PrimeIcons class shown before the title */
    icon?: string
    /** Changes only the 1px border colour */
    tone?: SectionCardTone
  }>(),
  { title: undefined, description: undefined, icon: undefined, tone: 'neutral' },
)

const TONE_BORDERS: Record<SectionCardTone, string> = {
  neutral: 'border-neutral-border',
  brand: 'border-brand-primary/40',
  warning: 'border-semantic-warning/40',
  error: 'border-semantic-error/40',
}
const TONE_ICONS: Record<SectionCardTone, string> = {
  neutral: 'text-neutral-text-muted',
  brand: 'text-brand-primary',
  warning: 'text-semantic-warning',
  error: 'text-semantic-error',
}

const borderClass = computed(() => TONE_BORDERS[props.tone])
</script>

<template>
  <section
    class="section-card flex min-w-0 flex-col gap-shr-md rounded-shr-12 border bg-neutral-surface p-shr-lg font-poppins shadow-shr-subtle"
    :class="[borderClass, `section-card--${tone}`]"
  >
    <header
      v-if="title"
      class="flex flex-wrap items-start justify-between gap-shr-sm border-b border-neutral-divider pb-shr-sm"
      data-testid="section-card-header"
    >
      <div class="flex min-w-0 flex-1 basis-40 flex-col gap-shr-xs">
        <h3
          class="flex min-w-0 items-center gap-shr-sm break-words text-role-card-title font-semibold text-neutral-text"
        >
          <i v-if="icon" :class="[icon, TONE_ICONS[tone]]" aria-hidden="true"></i>
          <span>{{ title }}</span>
        </h3>
        <p v-if="description" class="text-role-caption text-neutral-text-muted">
          {{ description }}
        </p>
      </div>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-shr-sm">
        <slot name="actions" />
      </div>
    </header>

    <slot />

    <footer
      v-if="$slots.footer"
      class="flex flex-wrap items-center justify-end gap-shr-sm border-t border-neutral-divider pt-shr-md"
      data-testid="section-card-footer"
    >
      <slot name="footer" />
    </footer>
  </section>
</template>
