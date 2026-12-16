<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge } from '@/shared/components'

const props = defineProps<{
  id?: string
  name: string
  description: string
  startDate: string
  startTime?: string
  endDate: string
  endTime?: string
  status: string
  imageUrl?: string
  canEdit?: boolean
  canDelete?: boolean
}>()

const emit = defineEmits<{
  (e: 'view', id?: string): void
  (e: 'edit', id?: string): void
  (e: 'delete', id?: string): void
}>()

const htmlToPlain = (html: string, maxLength = 120): string => {
  if (!html) return 'No description provided.'

  const text = html
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim()

  if (!text) return 'No description provided.'
  return text.length > maxLength ? `${text.substring(0, maxLength).trim()}...` : text
}

const onView = (): void => emit('view', props.id)
const onEdit = (): void => emit('edit', props.id)
const onDelete = (): void => emit('delete', props.id)

const statusTone = (): 'brand' | 'success' | 'warning' | 'danger' => {
  if (props.status === 'Cancelled') return 'danger'
  if (props.status === 'Completed' || props.status === 'Ongoing') return 'success'
  if (props.status === 'Scheduled') return 'brand'
  return 'warning'
}

const formattedRange = (): string => {
  const start = props.startDate
    ? `${props.startDate}${props.startTime ? `, ${props.startTime}` : ''}`
    : 'Start not set'
  const end = props.endDate ? `${props.endDate}${props.endTime ? `, ${props.endTime}` : ''}` : '—'
  return `${start} — ${end}`
}

const coverImage = computed(
  () => props.imageUrl || '@/assets/events/istockphoto-1371940128-612x612.jpg',
)
const isTerminalStatus = computed(() => ['Completed', 'Cancelled'].includes(props.status))
</script>

<template>
  <div
    class="event-card group relative flex min-h-[240px] cursor-pointer flex-col justify-between rounded-shr-12 border border-neutral-border bg-neutral-surface p-shr-md shadow-shr-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-primary/50 hover:shadow-md"
    @click="onView"
  >
    <img
      v-if="props.imageUrl"
      :src="coverImage"
      alt="Event Image"
      class="absolute top-0 left-0 right-0 h-[120px] w-full rounded-t-shr-12 object-cover"
    />

    <div class="flex flex-col gap-2">
      <div class="flex items-start justify-between gap-2">
        <h3
          class="font-poppins text-role-card-title font-semibold text-neutral-text group-hover:text-brand-primary line-clamp-1 transition-colors"
        >
          {{ props.name }}
        </h3>

        <div class="flex items-center gap-1 shrink-0" @click.stop>
          <button
            type="button"
            class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-divider bg-neutral-surface text-neutral-text hover:bg-brand-primary-light hover:text-brand-primary"
            title="View event"
            aria-label="View event"
            @click="onView"
          >
            <i class="pi pi-eye text-sm" aria-hidden="true"></i>
          </button>
          <button
            v-if="props.canEdit && !isTerminalStatus"
            type="button"
            class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-divider bg-neutral-surface text-neutral-text hover:bg-brand-primary-light hover:text-brand-primary"
            title="Edit event"
            aria-label="Edit event"
            @click="onEdit"
          >
            <i class="pi pi-pencil text-sm" aria-hidden="true"></i>
          </button>
          <button
            v-if="props.canDelete"
            type="button"
            class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-divider bg-neutral-surface text-neutral-text hover:bg-red-50 hover:text-red-600"
            title="Delete event"
            aria-label="Delete event"
            @click="onDelete"
          >
            <i class="pi pi-trash text-sm" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <p class="font-poppins text-role-body text-neutral-text-secondary text-sm line-clamp-2">
        {{ htmlToPlain(props.description) }}
      </p>
    </div>

    <div class="mt-4 flex flex-col gap-2 border-t border-neutral-divider pt-3">
      <div class="flex items-center justify-between gap-2">
        <span
          class="inline-flex items-center gap-1.5 font-poppins text-role-caption text-neutral-text-muted"
        >
          <i class="pi pi-calendar text-xs" aria-hidden="true"></i>
          <span>{{ formattedRange() }}</span>
        </span>
        <AppBadge :value="props.status" :tone="statusTone()" size="sm" class="shrink-0" />
      </div>

      <div
        class="flex items-center justify-between gap-2 font-poppins text-role-caption text-neutral-text-muted"
      >
        <span class="inline-flex items-center gap-1.5">
          <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
          <span class="truncate">{{ props.startDate ? 'Venue scheduled' : 'Venue TBD' }}</span>
        </span>
        <span class="font-medium text-neutral-text-secondary">{{ props.status }}</span>
      </div>
    </div>
  </div>
</template>
