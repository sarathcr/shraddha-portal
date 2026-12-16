<script setup lang="ts">
import { AppFloatLabel, AppInputText, AppSelect } from '@/shared/components'
import EventTypeSelect from './EventTypeSelect.vue'
import type { EventFormData, EventType } from '@/modules/events/types/event.types'

const props = defineProps<{
  errors: Partial<Record<keyof EventFormData, string>>
  hasSubmitted: boolean
  eventTypes: EventType[]
  approvedRequests: Array<{ id: string; title: string }>
  approvedRequestsLoading: boolean
  approvedRequestsError: string | null
  isRequestBacked: boolean
  isCustomEventType: boolean
  getSelectedRequest: (id: unknown) => { title: string } | undefined
  onRetryRequests: () => void
}>()

const name = defineModel<string>('name', { required: true })
const eventTypeId = defineModel<string>('eventTypeId', { required: true })
const requestId = defineModel<string>('requestId', { required: true })
</script>

<template>
  <div>
    <AppFloatLabel variant="on">
      <AppInputText
        id="name"
        v-model="name"
        class="w-full"
        :class="{ '!border-red-500': props.errors.name && props.hasSubmitted }"
      />
      <label for="name" class="font-poppins text-role-label"
        >Event Name <span class="text-semantic-error">*</span></label
      >
    </AppFloatLabel>
    <small
      v-if="props.errors.name && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.name }}
    </small>
  </div>

  <div>
    <AppFloatLabel variant="on">
      <EventTypeSelect
        v-model="eventTypeId"
        :options="props.eventTypes"
        :invalid="Boolean(props.errors.eventTypeId && props.hasSubmitted)"
      />
      <label for="eventTypeId" class="font-poppins text-role-label"
        >Event Type <span class="text-semantic-error">*</span></label
      >
    </AppFloatLabel>
    <small
      v-if="props.errors.eventTypeId && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.eventTypeId }}
    </small>
  </div>

  <div v-if="props.isRequestBacked" class="md:col-span-2">
    <AppFloatLabel variant="on">
      <AppSelect
        id="requestId"
        v-model="requestId"
        :options="props.approvedRequests"
        option-label="title"
        option-value="id"
        class="w-full"
        :class="{ '!border-red-500': props.errors.requestId && props.hasSubmitted }"
        :loading="props.approvedRequestsLoading"
        :disabled="
          props.approvedRequestsLoading ||
          Boolean(props.approvedRequestsError) ||
          props.approvedRequests.length === 0
        "
      >
        <template #value="slotProps">
          <span v-if="props.getSelectedRequest(slotProps.value)?.title">
            {{ props.getSelectedRequest(slotProps.value)?.title }}
          </span>
          <span v-else class="text-role-label text-neutral-text-muted"
            >Select Approved Request</span
          >
        </template>
      </AppSelect>
    </AppFloatLabel>
    <small
      v-if="props.errors.requestId && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.requestId }}
    </small>
    <small v-if="props.approvedRequestsLoading" class="text-neutral-text-muted"
      >Loading approved requests…</small
    >
    <small v-else-if="props.approvedRequestsError" class="text-semantic-error">
      {{ props.approvedRequestsError }}
      <button type="button" class="ml-2 font-semibold underline" @click="props.onRetryRequests">
        Retry
      </button>
    </small>
    <small v-else-if="props.approvedRequests.length === 0" class="text-neutral-text-muted"
      >No approved requests available.</small
    >
  </div>
</template>
