<script setup lang="ts">
import { EmptyState, PageLayout } from '@/shared/components'

withDefaults(
  defineProps<{
    title: string
    icon?: string
  }>(),
  { icon: 'pi pi-clock' },
)
</script>

<template>
  <PageLayout :title="title">
    <EmptyState title="Coming soon" :icon="icon" />
  </PageLayout>
</template>
