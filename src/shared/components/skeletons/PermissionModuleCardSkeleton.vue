<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'
</script>

<template>
  <section class="overflow-hidden rounded-lg border border-neutral-divider bg-white p-3">
    <div class="flex items-center justify-between border-b border-neutral-divider pb-2 mb-3">
      <AppSkeleton width="35%" height="1.25rem" />
      <AppSkeleton width="2rem" height="1.25rem" borderRadius="4px" />
    </div>
    <div class="flex flex-wrap items-center gap-4 py-1">
      <div v-for="i in 4" :key="i" class="flex items-center gap-2">
        <AppSkeleton size="1.25rem" borderRadius="4px" />
        <AppSkeleton width="60px" height="1rem" />
      </div>
    </div>
  </section>
</template>
