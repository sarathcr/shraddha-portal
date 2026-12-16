<script setup lang="ts">
import { RichTextContent } from '@/shared/components'
import type { Event } from '@/modules/events/types/event.types'

defineProps<{
  event: Event
  eventTypeName: string
  committeeName: string
  requestName: string
  associatedRequestVisible: boolean
}>()
</script>

<template>
  <div class="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 sm:p-6">
    <div>
      <h3 class="font-poppins text-role-label text-neutral-text-muted">Event Type</h3>
      <p class="font-poppins text-role-body text-neutral-text">
        {{ eventTypeName || event.eventTypeName || event.eventTypeId || '—' }}
      </p>
    </div>
    <div>
      <h3 class="font-poppins text-role-label text-neutral-text-muted">Committee</h3>
      <p class="font-poppins text-role-body text-neutral-text">
        {{ committeeName || event.committeeName || '—' }}
      </p>
    </div>
    <div v-if="associatedRequestVisible">
      <h3 class="font-poppins text-role-label text-neutral-text-muted">Associated Request</h3>
      <p
        data-testid="event-associated-request-value"
        class="font-poppins text-role-body text-neutral-text"
      >
        {{ requestName || event.requestName || '—' }}
      </p>
    </div>
    <div class="md:col-span-2">
      <h3 class="font-poppins text-role-label text-neutral-text-muted">Description</h3>
      <RichTextContent
        data-testid="event-description-content"
        class="font-poppins text-role-body text-neutral-text"
        :content="event.description || '<p>—</p>'"
      />
    </div>
  </div>
</template>
