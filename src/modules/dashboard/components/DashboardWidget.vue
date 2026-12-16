<script setup lang="ts">
import { AppButton, AppSkeleton, NoData, SectionCard } from '@/shared/components'
import type { WidgetStatus } from '../types/dashboard.types'

/** One widget shell: title, then a skeleton, an error with Retry, an empty message or the content */
withDefaults(
  defineProps<{
    title: string
    description?: string
    status: WidgetStatus
    error?: string | null
    emptyTitle?: string
    emptyIcon?: string
    /** Height of the loading skeleton, in rem, so the card does not jump when data arrives */
    skeletonHeight?: string
  }>(),
  {
    description: undefined,
    error: null,
    emptyTitle: 'Nothing to show yet',
    emptyIcon: 'pi pi-inbox',
    skeletonHeight: '14rem',
  },
)

defineEmits<{ (e: 'retry'): void }>()
</script>

<template>
  <SectionCard :title="title" :description="description" class="w-full">
    <template v-if="status === 'ready'" #actions>
      <slot name="actions" />
    </template>

    <div v-if="status === 'loading'" data-testid="widget-loading" aria-busy="true">
      <AppSkeleton width="100%" :height="skeletonHeight" borderRadius="0.75rem" />
    </div>

    <div
      v-else-if="status === 'error'"
      class="flex flex-col items-center gap-shr-md py-shr-lg text-center"
      role="alert"
      data-testid="widget-error"
    >
      <i class="pi pi-exclamation-triangle text-shr-2xl text-semantic-error" aria-hidden="true"></i>
      <p class="text-role-label text-neutral-text-secondary">
        {{ error || 'This section could not be loaded.' }}
      </p>
      <AppButton
        label="Retry"
        icon="pi pi-refresh"
        variant="primary"
        outlined
        size="small"
        @click="$emit('retry')"
      />
    </div>

    <NoData
      v-else-if="status === 'empty'"
      size="sm"
      :icon="emptyIcon"
      :title="emptyTitle"
      data-testid="widget-empty"
    />

    <slot v-else />
  </SectionCard>
</template>
