<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'

withDefaults(
  defineProps<{
    /**
     * Number of label-and-input placeholder pairs
     * @default 4
     */
    rows?: number
    /**
     * Show a placeholder for the Reset / Apply footer. The Advanced Filter turns this off
     * because it keeps its own (disabled) footer while loading.
     * @default true
     */
    footer?: boolean
  }>(),
  { rows: 4, footer: true },
)
</script>

<template>
  <div
    class="advanced-filter-skeleton flex flex-col gap-shr-lg"
    aria-busy="true"
    aria-live="polite"
    data-testid="advanced-filter-skeleton"
  >
    <div class="grid grid-cols-1 gap-4 @min-[40rem]:grid-cols-2">
      <div
        v-for="n in rows"
        :key="n"
        class="flex flex-col gap-shr-xs"
        data-testid="advanced-filter-skeleton-row"
      >
        <AppSkeleton width="35%" height="0.875rem" class="!rounded-shr-4" />
        <AppSkeleton width="100%" height="2.5rem" class="!rounded-lg" />
      </div>
    </div>
    <div v-if="footer" class="flex justify-end gap-2" data-testid="advanced-filter-skeleton-footer">
      <AppSkeleton width="5rem" height="2.5rem" class="!rounded-xl" />
      <AppSkeleton width="5rem" height="2.5rem" class="!rounded-xl" />
    </div>
  </div>
</template>
