<script setup lang="ts">
import { computed } from 'vue'

/**
 * Shared "no data" / "no results" placeholder for lists, tables, drawers and card sections.
 * - variant `empty`: nothing exists yet. `no-results`: a search or filter matched nothing.
 * - size `sm` for inline use inside cards; `md` for lists, tables and drawers.
 * For a full-page first-run screen with a call to action, use EmptyState instead.
 */
export type NoDataVariant = 'empty' | 'no-results'
export type NoDataSize = 'sm' | 'md'

const props = withDefaults(
  defineProps<{
    variant?: NoDataVariant
    size?: NoDataSize
    title?: string
    icon?: string
    bordered?: boolean
  }>(),
  {
    variant: 'empty',
    size: 'md',
    title: undefined,
    icon: undefined,
    bordered: false,
  },
)

const DEFAULTS: Record<NoDataVariant, { title: string; icon: string }> = {
  empty: {
    title: 'No records found',
    icon: 'pi pi-inbox',
  },
  'no-results': {
    title: 'No results found',
    icon: 'pi pi-search',
  },
}

const resolvedTitle = computed(() => props.title ?? DEFAULTS[props.variant].title)
const resolvedIcon = computed(() => props.icon ?? DEFAULTS[props.variant].icon)
const isSmall = computed(() => props.size === 'sm')
</script>

<template>
  <div
    class="flex w-full font-poppins"
    :class="[
      isSmall
        ? 'items-center gap-shr-md px-shr-md py-shr-md text-left'
        : 'flex-col items-center gap-shr-sm px-shr-lg py-shr-6xl text-center',
      bordered
        ? 'rounded-shr-12 border border-dashed border-neutral-divider bg-neutral-background'
        : '',
    ]"
    role="status"
    data-testid="no-data"
    :data-variant="variant"
  >
    <span
      class="flex shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-brand-primary"
      :class="isSmall ? 'size-8' : 'mb-shr-xs size-14'"
      aria-hidden="true"
    >
      <!-- `!` needed: PrimeVue's unlayered `.pi { font-size }` beats Tailwind utilities -->
      <i :class="[resolvedIcon, isSmall ? '!text-shr-sm' : '!text-shr-2xl']" />
    </span>

    <div class="flex min-w-0 flex-col" :class="isSmall ? 'gap-0.5' : 'items-center gap-shr-xs'">
      <p
        class="font-semibold text-neutral-text"
        :class="isSmall ? 'text-role-label' : 'text-role-card-title'"
        data-testid="no-data-title"
      >
        <slot name="title">{{ resolvedTitle }}</slot>
      </p>
    </div>

    <div v-if="$slots.action" :class="isSmall ? 'ml-auto shrink-0' : 'mt-shr-sm'">
      <slot name="action" />
    </div>
  </div>
</template>
