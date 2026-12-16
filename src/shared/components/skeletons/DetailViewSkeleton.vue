<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'
</script>

<template>
  <div class="detail-view-skeleton w-full space-y-6 p-4 sm:p-6" aria-busy="true" aria-live="polite">
    <!-- Header -->
    <div
      class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-divider"
    >
      <div class="space-y-2">
        <AppSkeleton width="220px" height="2rem" />
        <AppSkeleton width="140px" height="1.25rem" />
      </div>
      <div class="flex gap-2">
        <AppSkeleton width="90px" height="2.25rem" borderRadius="6px" />
        <AppSkeleton width="90px" height="2.25rem" borderRadius="6px" />
      </div>
    </div>

    <!-- Info Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="i in 6"
        :key="i"
        class="p-4 bg-white rounded-lg border border-neutral-divider space-y-2"
      >
        <AppSkeleton width="40%" height="0.875rem" />
        <AppSkeleton width="70%" height="1.25rem" />
      </div>
    </div>

    <!-- Main Content Area -->
    <div class="p-6 bg-white rounded-lg border border-neutral-divider space-y-4">
      <AppSkeleton width="25%" height="1.5rem" />
      <AppSkeleton width="100%" height="1rem" />
      <AppSkeleton width="95%" height="1rem" />
      <AppSkeleton width="80%" height="1rem" />
    </div>
  </div>
</template>
