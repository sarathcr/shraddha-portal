<script setup lang="ts">
import { AppToast, PageLayout } from '@/shared/components'
import MonthlyCollectionSettings from '../components/MonthlyCollectionSettings.vue'

/** Settings › General: setting sections inside one panel */
</script>

<template>
  <PageLayout title="General">
    <AppToast />
    <div
      class="rounded-shr-12 border border-neutral-border bg-neutral-surface p-shr-lg"
      data-testid="settings-panel"
    >
      <MonthlyCollectionSettings />
    </div>
  </PageLayout>
</template>
