<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'

withDefaults(
  defineProps<{
    height?: string
  }>(),
  {
    height: '260px',
  },
)
</script>

<template>
  <div
    class="chart-skeleton w-full flex flex-col justify-between p-4"
    :style="{ height }"
    aria-busy="true"
    aria-live="polite"
  >
    <div class="flex items-center justify-between mb-4">
      <AppSkeleton width="30%" height="1.25rem" />
      <AppSkeleton width="15%" height="1.25rem" />
    </div>
    <div class="flex items-end justify-between gap-3 h-[70%]">
      <AppSkeleton width="12%" height="40%" borderRadius="4px" />
      <AppSkeleton width="12%" height="75%" borderRadius="4px" />
      <AppSkeleton width="12%" height="55%" borderRadius="4px" />
      <AppSkeleton width="12%" height="90%" borderRadius="4px" />
      <AppSkeleton width="12%" height="65%" borderRadius="4px" />
      <AppSkeleton width="12%" height="80%" borderRadius="4px" />
    </div>
    <div class="flex justify-between mt-3">
      <AppSkeleton width="10%" height="0.75rem" />
      <AppSkeleton width="10%" height="0.75rem" />
      <AppSkeleton width="10%" height="0.75rem" />
      <AppSkeleton width="10%" height="0.75rem" />
      <AppSkeleton width="10%" height="0.75rem" />
      <AppSkeleton width="10%" height="0.75rem" />
    </div>
  </div>
</template>
