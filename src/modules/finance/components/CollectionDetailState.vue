<script setup lang="ts">
import { AppAlert, AppButton, AppSkeleton } from '@/shared/components'

/** Loading, not-found and error states shared by the collection details pages */
defineProps<{
  loading: boolean
  notFound: boolean
  error: string | null
  notFoundText: string
}>()

const emit = defineEmits<{ (e: 'back'): void; (e: 'retry'): void }>()
</script>

<template>
  <div v-if="loading" class="flex flex-col gap-shr-md" data-testid="detail-loading">
    <AppSkeleton height="4rem" />
    <AppSkeleton height="12rem" />
  </div>
  <div
    v-else-if="notFound"
    class="flex flex-col items-start gap-shr-md"
    data-testid="detail-not-found"
  >
    <p class="font-poppins text-role-body text-neutral-text">{{ notFoundText }}</p>
    <AppButton label="Back" icon="pi pi-arrow-left" variant="secondary" @click="emit('back')" />
  </div>
  <AppAlert v-else-if="error" tone="error" :message="error" data-testid="detail-error">
    <template #actions>
      <AppButton
        label="Retry"
        icon="pi pi-refresh"
        variant="secondary"
        size="small"
        @click="emit('retry')"
      />
    </template>
  </AppAlert>
</template>
