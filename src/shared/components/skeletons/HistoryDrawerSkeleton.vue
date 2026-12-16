<script setup lang="ts">
import Skeleton from 'primevue/skeleton'

withDefaults(
  defineProps<{
    /**
     * Number of timeline event placeholders to render
     * @default 3
     */
    count?: number
  }>(),
  {
    count: 3,
  },
)
</script>

<template>
  <div class="history-drawer-skeleton flex flex-col" aria-busy="true" aria-live="polite">
    <div v-for="n in count" :key="n" class="flex gap-shr-md pb-shr-lg last:pb-0">
      <Skeleton shape="circle" size="2rem" class="shrink-0" />
      <div class="flex min-w-0 flex-1 flex-col gap-shr-sm">
        <Skeleton width="60%" height="0.875rem" class="!rounded-shr-4" />
        <Skeleton width="40%" height="0.75rem" class="!rounded-shr-4" />
        <Skeleton width="100%" height="3.5rem" class="!rounded-shr-12" />
      </div>
    </div>
  </div>
</template>
