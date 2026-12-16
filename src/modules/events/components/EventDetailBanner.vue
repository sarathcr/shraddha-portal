<script setup lang="ts">
import { computed, ref } from 'vue'
import { AppBadge, SectionCard } from '@/shared/components'
import type { Event } from '@/modules/events/types/event.types'
import { formatEventDateTime } from '@/shared/utils/dateUtils'
import { capitalizeFirst } from '@/shared/utils/nameUtils'
import bannerImage from '@/assets/events/event-detail-banner.jpg'

const props = defineProps<{ event: Event }>()

// The event's own cover image; the shared design artwork when it has none or it fails to load
const failedUrl = ref('')
const coverUrl = computed((): string =>
  props.event.imageUrl && props.event.imageUrl !== failedUrl.value ? props.event.imageUrl : '',
)

const formattedDateAndTime = (dateValue?: string, timeValue?: string): string =>
  formatEventDateTime(dateValue, timeValue)
</script>

<template>
  <SectionCard class="overflow-hidden border-0! p-0!">
    <section
      data-testid="event-detail-banner"
      class="relative min-h-52 overflow-hidden rounded-shr-12"
    >
      <img
        v-if="coverUrl"
        :src="coverUrl"
        :alt="event.name"
        class="absolute inset-0 h-full w-full object-cover"
        data-testid="event-detail-banner-image"
        @error="failedUrl = coverUrl"
      />
      <!-- No cover image: the design artwork, anchored right so the speaker stays in view -->
      <img
        v-else
        :src="bannerImage"
        alt=""
        class="absolute inset-0 h-full w-full object-cover object-right"
        data-testid="event-detail-banner-default"
      />
      <!-- Keeps the white title readable over any uploaded photo -->
      <div
        v-if="coverUrl"
        class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20"
        aria-hidden="true"
      />
      <div
        class="absolute bottom-0 left-0 z-10 flex max-w-[85%] flex-col gap-2 p-5 text-white sm:p-7"
      >
        <div class="flex items-center gap-3">
          <h2
            data-testid="event-detail-title"
            class="break-words font-poppins text-role-section-heading font-semibold text-white"
          >
            {{ event.name }}
          </h2>
          <AppBadge
            data-testid="event-detail-status"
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
          />
        </div>
        <p class="font-poppins text-role-body text-white/90">
          {{ formattedDateAndTime(event.startDate, event.startTime) }}
          <span v-if="event.endDate">
            · {{ formattedDateAndTime(event.endDate, event.endTime) }}</span
          >
        </p>
        <p v-if="event.venue" class="font-poppins text-role-caption text-white/90">
          <i class="pi pi-map-marker mr-1" aria-hidden="true" />{{ capitalizeFirst(event.venue) }}
        </p>
      </div>
    </section>
  </SectionCard>
</template>
