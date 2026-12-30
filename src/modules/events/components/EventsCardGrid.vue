<script setup lang="ts">
import { ref } from 'vue'
import { AppBadge, AppCard, AppCardGrid, RecordActionMenu } from '@/shared/components'
import type { Event } from '@/modules/events/types/event.types'
import { toEventCard } from '@/modules/events/utils/eventCardMapper'
import bannerImage from '@/assets/events/event-detail-banner.jpg'
import EventCardPagination from './EventCardPagination.vue'

const props = defineProps<{
  events: Event[]
  loading: boolean
  canUpdate: boolean
  canDelete: boolean
  pageNumber: number
  pageSize: number
  totalRecords: number
}>()

const emit = defineEmits<{
  (event: 'view', id: string): void
  (event: 'edit', id: string | number): void
  (event: 'delete', id: string): void
  (event: 'page-change', pageNumber: number): void
}>()

const failedImageUrls = ref<Set<string>>(new Set())
const markImageFailed = (url: string): void => {
  failedImageUrls.value = new Set(failedImageUrls.value).add(url)
}
</script>

<template>
  <div data-testid="events-card-grid" class="bg-neutral-background/30 p-4 sm:p-6">
    <AppCardGrid :loading="props.loading">
      <AppCard
        v-for="event in props.events"
        :key="event.id"
        v-bind="toEventCard(event)"
        :status="undefined"
        compact
        clickable
        test-id-prefix="event-card"
        :data-testid="`event-card-${event.id}`"
        @click="emit('view', event.id ?? '')"
      >
        <template #header>
          <div class="relative h-36 w-full sm:h-40" :data-testid="`event-card-media-${event.id}`">
            <img
              v-if="event.imageUrl && !failedImageUrls.has(event.imageUrl)"
              :src="event.imageUrl"
              :alt="event.name"
              class="h-full w-full object-cover"
              :data-testid="`event-card-image-${event.id}`"
              @error="markImageFailed(event.imageUrl)"
            />
            <img
              v-else
              :src="bannerImage"
              alt=""
              class="h-full w-full object-cover object-right"
              :data-testid="`event-card-banner-default-${event.id}`"
            />
            <AppBadge
              :value="event.status"
              :tone="
                event.status === 'Cancelled'
                  ? 'danger'
                  : event.status === 'Completed' || event.status === 'Ongoing'
                    ? 'success'
                    : event.status === 'Scheduled'
                      ? 'brand'
                      : 'warning'
              "
              size="sm"
              class="absolute right-3 top-3"
              :data-testid="`event-card-status-${event.id}`"
            />
          </div>
        </template>
        <template #actions>
          <RecordActionMenu
            :title="`Actions for ${event.name}`"
            :data-testid="`actions-event-card-${event.id ?? event.name}`"
            :can-update="props.canUpdate && !['Completed', 'Cancelled'].includes(event.status)"
            :can-view="true"
            :can-view-history="false"
            :can-delete="props.canDelete"
            @view="emit('view', event.id ?? '')"
            @edit="emit('edit', event.id ?? '')"
            @delete="emit('delete', event.id ?? '')"
          />
        </template>
      </AppCard>
    </AppCardGrid>

    <EventCardPagination
      :page-number="props.pageNumber"
      :page-size="props.pageSize"
      :total-records="props.totalRecords"
      :loading="props.loading"
      @change="emit('page-change', $event)"
    />
  </div>
</template>
