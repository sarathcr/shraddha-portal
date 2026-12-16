<script setup lang="ts">
import AppCard from '../AppCard.vue'
import AppSkeleton from '../AppSkeleton.vue'

withDefaults(
  defineProps<{
    hasHeader?: boolean
    hasFooter?: boolean
    lines?: number
  }>(),
  {
    hasHeader: false,
    hasFooter: false,
    lines: 3,
  },
)
</script>

<template>
  <AppCard :avatar="false" class="w-full">
    <template v-if="hasHeader" #header>
      <AppSkeleton height="140px" class="rounded-t-lg w-full" />
    </template>
    <template #title>
      <AppSkeleton width="50%" height="1.5rem" class="mb-2" />
    </template>
    <template #subtitle>
      <AppSkeleton width="30%" height="1rem" class="mb-4" />
    </template>
    <template #content>
      <div class="flex flex-col gap-2">
        <AppSkeleton
          v-for="i in lines"
          :key="i"
          :width="i === lines ? '60%' : '100%'"
          height="1rem"
        />
      </div>
    </template>
    <template v-if="hasFooter" #footer>
      <div class="flex justify-end gap-2 pt-2">
        <AppSkeleton width="80px" height="2rem" borderRadius="6px" />
        <AppSkeleton width="80px" height="2rem" borderRadius="6px" />
      </div>
    </template>
  </AppCard>
</template>
