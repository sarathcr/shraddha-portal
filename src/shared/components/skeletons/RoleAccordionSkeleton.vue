<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'

withDefaults(
  defineProps<{
    count?: number
  }>(),
  {
    count: 3,
  },
)
</script>

<template>
  <div class="divide-y divide-neutral-divider" aria-busy="true" aria-live="polite">
    <div v-for="i in count" :key="i" class="flex items-center justify-between p-4 bg-white">
      <div class="flex items-center gap-3 w-1/3">
        <AppSkeleton shape="circle" size="2rem" />
        <div class="flex flex-col gap-1 w-full">
          <AppSkeleton width="60%" height="1.25rem" />
          <AppSkeleton width="40%" height="0.875rem" />
        </div>
      </div>
      <div class="flex items-center gap-4">
        <AppSkeleton width="80px" height="1.5rem" borderRadius="12px" />
        <AppSkeleton size="1.5rem" borderRadius="4px" />
      </div>
    </div>
  </div>
</template>
