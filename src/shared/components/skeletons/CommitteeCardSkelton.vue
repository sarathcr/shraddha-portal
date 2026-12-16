<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'
</script>

<template>
  <div
    class="bg-white w-full p-4 min-h-[120px] rounded-md shadow-md hover:bg-gray-50 transition relative"
  >
    <div class="absolute top-4 right-4 p-3 rounded-md">
      <AppSkeleton shape="circle" size="2rem" />
    </div>

    <div class="flex flex-col justify-between h-full pr-16">
      <AppSkeleton height="1.25rem" width="40%" class="mb-2" />
      <AppSkeleton height="2rem" width="60%" class="mb-2" />
      <AppSkeleton height="1rem" width="50%" />
    </div>
  </div>
</template>
