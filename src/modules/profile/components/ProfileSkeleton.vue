<script setup lang="ts">
import { AppSkeleton, SectionCard } from '@/shared/components'
</script>

<template>
  <div
    class="flex flex-col gap-shr-2xl"
    role="status"
    aria-busy="true"
    aria-label="Loading profile"
  >
    <SectionCard class="overflow-hidden">
      <div class="-mx-shr-lg -mt-shr-lg flex flex-col">
        <AppSkeleton width="100%" height="6rem" borderRadius="0" />
        <div
          class="flex flex-col items-center gap-shr-md px-shr-lg sm:flex-row sm:items-start sm:gap-shr-xl sm:px-shr-2xl"
        >
          <AppSkeleton shape="circle" size="6rem" class="relative -mt-12 shrink-0" />
          <div
            class="flex w-full min-w-0 flex-1 flex-col items-center gap-shr-sm sm:items-start sm:pt-shr-md"
          >
            <AppSkeleton width="40%" height="1.5rem" />
            <AppSkeleton width="60%" height="1rem" />
            <AppSkeleton width="30%" height="1.5rem" />
          </div>
        </div>
      </div>
    </SectionCard>
    <div class="grid grid-cols-1 items-start gap-shr-2xl lg:grid-cols-3">
      <SectionCard class="lg:col-span-2">
        <AppSkeleton width="50%" height="1.5rem" />
        <AppSkeleton v-for="row in 3" :key="row" width="100%" height="3.5rem" />
      </SectionCard>
      <SectionCard>
        <AppSkeleton width="50%" height="1.5rem" />
        <AppSkeleton width="100%" height="6rem" />
      </SectionCard>
    </div>
  </div>
</template>
