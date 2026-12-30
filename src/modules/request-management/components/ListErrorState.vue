<script setup lang="ts">
import { AppButton } from '@/shared/components'

withDefaults(
  defineProps<{
    message: string
    testId: string
    showRetry?: boolean
  }>(),
  { showRetry: true },
)

const emit = defineEmits<{
  (e: 'retry'): void
}>()
</script>

<template>
  <div
    :data-testid="testId"
    class="flex flex-col items-center justify-center py-16 px-shr-md text-center"
    role="alert"
  >
    <i class="pi pi-exclamation-triangle text-3xl text-semantic-error mb-3" aria-hidden="true"></i>
    <p
      class="font-poppins text-role-body text-neutral-text-muted max-w-sm"
      :class="{ 'mb-4': showRetry }"
    >
      {{ message }}
    </p>
    <AppButton
      v-if="showRetry"
      :data-testid="`${testId}-retry`"
      label="Retry"
      icon="pi pi-refresh"
      variant="primary"
      @click="emit('retry')"
    />
  </div>
</template>
