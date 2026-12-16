<script setup lang="ts">
import AppCard from '../AppCard.vue'
import AppSkeleton from '../AppSkeleton.vue'
</script>

<template>
  <AppCard :avatar="false">
    <template #header>
      <AppSkeleton height="180px" class="rounded-t-lg w-full" />
    </template>

    <template #title>
      <AppSkeleton width="60%" height="18px" />
    </template>

    <template #content>
      <div class="flex flex-col gap-2">
        <AppSkeleton width="90%" height="14px" />
        <AppSkeleton width="80%" height="14px" />
        <AppSkeleton width="70%" height="14px" />
      </div>
    </template>

    <template #footer>
      <AppSkeleton width="40%" height="14px" class="ml-auto" />
    </template>
  </AppCard>
</template>
