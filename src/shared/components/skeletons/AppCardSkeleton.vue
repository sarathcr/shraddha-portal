<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'

/** Loading placeholder with the same outer geometry as `AppCard`. */
withDefaults(
  defineProps<{
    hasAvatar?: boolean
    metaCount?: number
    hasFooter?: boolean
  }>(),
  { hasAvatar: true, metaCount: 2, hasFooter: false },
)
</script>

<template>
  <div
    class="flex h-full flex-col gap-shr-md rounded-shr-12 border border-neutral-border bg-neutral-surface p-shr-md shadow-shr-subtle"
    aria-busy="true"
    aria-live="polite"
    data-testid="app-card-skeleton"
  >
    <span class="sr-only">Loading</span>
    <div class="flex items-start gap-shr-md">
      <AppSkeleton
        v-if="hasAvatar"
        shape="circle"
        size="40px"
        class="shrink-0"
        data-testid="app-card-skeleton-avatar"
      />
      <div class="flex min-w-0 flex-1 flex-col gap-shr-sm pt-shr-xs">
        <AppSkeleton width="70%" height="16px" />
        <AppSkeleton width="40%" height="12px" />
      </div>
      <AppSkeleton width="64px" height="20px" border-radius="9999px" class="shrink-0" />
    </div>

    <div class="flex flex-col gap-shr-sm">
      <AppSkeleton width="100%" height="12px" />
      <AppSkeleton width="80%" height="12px" />
    </div>

    <div
      v-if="metaCount > 0"
      class="mt-auto flex flex-wrap gap-x-shr-lg gap-y-shr-sm border-t border-neutral-divider pt-shr-md"
    >
      <AppSkeleton
        v-for="n in metaCount"
        :key="n"
        width="96px"
        height="12px"
        data-testid="app-card-skeleton-meta"
      />
    </div>

    <div v-if="hasFooter" class="flex justify-end" data-testid="app-card-skeleton-footer">
      <AppSkeleton width="80px" height="32px" border-radius="8px" />
    </div>
  </div>
</template>
