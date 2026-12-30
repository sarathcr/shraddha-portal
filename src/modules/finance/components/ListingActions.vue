<script setup lang="ts">
import { ViewModeToggle } from '@/shared/components'
import type { ViewMode } from '@/shared/components/ViewModeToggle.vue'

/**
 * A listing's action row, as on the Events page: an optional search box on the left (`#search`),
 * then on the right the Table/Card toggle and the Add or Create button from the default slot.
 * Without a button the toggle keeps its place. `#note` is a full-width message below the row.
 */
defineProps<{ view: ViewMode; viewDisabled?: boolean }>()

const emit = defineEmits<{ (e: 'update:view', view: ViewMode): void }>()
</script>

<template>
  <header
    class="flex flex-wrap items-center justify-end gap-3 border-b border-neutral-divider p-4 sm:px-6"
  >
    <div v-if="$slots.search" class="min-w-0 flex-1" data-testid="listing-search">
      <slot name="search" />
    </div>
    <div class="flex shrink-0 items-center gap-3" data-testid="listing-actions">
      <ViewModeToggle
        :modelValue="view"
        :disabled="viewDisabled"
        @update:modelValue="(next) => emit('update:view', next)"
      />
      <slot />
    </div>
    <slot name="note" />
  </header>
</template>
