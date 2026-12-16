<script setup lang="ts">
import { NoData, SectionCard } from '@/shared/components'
</script>

<template>
  <div class="flex w-full flex-col gap-shr-xl pb-shr-2xl">
    <SectionCard
      title="Recent Activity"
      description="Latest requests, approvals and updates"
      class="w-full"
      data-testid="activities-coming-soon"
    >
      <NoData size="sm" icon="pi pi-bell" title="Coming Soon" />
    </SectionCard>
  </div>
</template>
