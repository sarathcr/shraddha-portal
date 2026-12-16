<script setup lang="ts">
import { AppToast, PageLayout } from '@/shared/components'
import MonthlyCollectionSettings from '../components/MonthlyCollectionSettings.vue'

/** Settings › General: a stack of setting accordions; more can be added as siblings */
</script>

<template>
  <PageLayout title="General">
    <AppToast />
    <div
      class="rounded-shr-12 border border-neutral-border bg-neutral-surface p-shr-lg"
      data-testid="settings-panel"
    >
      <div
        class="overflow-hidden rounded-shr-12 border border-neutral-divider divide-y divide-neutral-divider"
      >
        <MonthlyCollectionSettings />
      </div>
    </div>
  </PageLayout>
</template>
