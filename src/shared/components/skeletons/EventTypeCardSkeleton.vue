<script setup lang="ts">
import AppCard from '../AppCard.vue'
import AppSkeleton from '../AppSkeleton.vue'
</script>

<template>
  <AppCard :avatar="false" class="w-full">
    <template #title>
      <AppSkeleton width="100%" height="2rem" borderRadius="6px" />
    </template>
    <template #content>
      <AppSkeleton width="90%" height="1rem" borderRadius="6px" />
    </template>
  </AppCard>
</template>
