<script setup lang="ts">
export type ViewMode = 'table' | 'card'

/** Table / card switch for list pages, so every list offers the same control. */
const model = defineModel<ViewMode>({ required: true })
/** Greys out both modes, e.g. while the list has nothing to show */
defineProps<{ disabled?: boolean }>()

const MODES: { value: ViewMode; icon: string; title: string }[] = [
  { value: 'table', icon: 'pi pi-bars', title: 'Table View' },
  { value: 'card', icon: 'pi pi-th-large', title: 'Card View' },
]
</script>

<template>
  <div
    class="flex items-center gap-shr-xs rounded-shr-12 border border-neutral-border bg-neutral-background p-shr-xs"
    role="group"
    aria-label="View mode"
    :class="{ 'opacity-50': disabled }"
  >
    <button
      v-for="mode in MODES"
      :key="mode.value"
      type="button"
      :disabled="disabled"
      :data-testid="`view-mode-${mode.value}`"
      :title="mode.title"
      :aria-label="mode.title"
      :aria-pressed="model === mode.value"
      class="flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed"
      :class="
        model === mode.value
          ? 'bg-neutral-surface text-brand-primary shadow-shr-subtle'
          : 'text-neutral-text-muted hover:text-neutral-text'
      "
      @click="model = mode.value"
    >
      <i :class="mode.icon" class="text-shr-sm" aria-hidden="true"></i>
    </button>
  </div>
</template>
