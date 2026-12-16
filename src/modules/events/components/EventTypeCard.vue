<script setup lang="ts">
import { AppCard } from '@/shared/components'

const props = defineProps<{
  id: string
  title: string
  description?: string
}>()

const emit = defineEmits<{
  (e: 'select', payload: { id: string; name: string }): void
  (e: 'history', id: string): void
}>()
</script>

<template>
  <AppCard
    :avatar="false"
    :title="props.title"
    :description="props.description"
    empty-description="No description available."
    :aria-label="`Open ${props.title}`"
    clickable
    class="w-full"
    @click="emit('select', { id: props.id, name: props.title })"
  >
    <template #actions>
      <button
        type="button"
        class="rounded-shr-8 p-shr-sm text-neutral-text-muted hover:bg-brand-primary-light hover:text-brand-primary"
        :aria-label="`History of ${props.title}`"
        data-testid="event-type-card-history"
        @click="emit('history', props.id)"
      >
        <i class="pi pi-history" aria-hidden="true" />
      </button>
    </template>
  </AppCard>
</template>
