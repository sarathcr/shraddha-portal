<script setup lang="ts">
import {
  AppDatePicker,
  AppFloatLabel,
  AppInputText,
  AppSelect,
  AppEditor,
} from '@/shared/components'
import type { EventStatus, EventFormData } from '@/modules/events/types/event.types'

const props = defineProps<{
  errors: Partial<Record<keyof EventFormData, string>>
  hasSubmitted: boolean
  disabled: boolean
  statusOptions: Array<{ label: string; value: EventStatus }>
  todayStart: Date
  endDateMin: Date
}>()

const startDate = defineModel<Date | null>('startDate', { required: true })
const endDate = defineModel<Date | null>('endDate', { required: true })
const status = defineModel<EventStatus | ''>('status', { required: true })
const venue = defineModel<string>('venue', { required: true })
const description = defineModel<string>('description', { required: true })
</script>

<template>
  <div>
    <AppFloatLabel variant="on">
      <AppDatePicker
        id="startDate"
        v-model="startDate"
        selection-mode="single"
        show-time
        default-midnight
        hour-format="12"
        show-icon
        icon-display="input"
        date-format="dd-mm-yy"
        panel-class="!w-80 !min-w-0"
        :min-date="todayStart"
        class="w-full"
        :invalid="!!props.errors.startDate && props.hasSubmitted"
        :disabled="props.disabled"
      />
      <label for="startDate" class="font-poppins text-role-label"
        >Start Date and Time <span class="text-semantic-error">*</span></label
      >
    </AppFloatLabel>
    <small
      v-if="props.errors.startDate && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.startDate }}
    </small>
  </div>

  <div>
    <AppFloatLabel variant="on">
      <AppDatePicker
        id="endDate"
        v-model="endDate"
        selection-mode="single"
        show-time
        default-midnight
        hour-format="12"
        show-icon
        icon-display="input"
        date-format="dd-mm-yy"
        panel-class="!w-80 !min-w-0"
        :min-date="endDateMin"
        class="w-full"
        :invalid="!!props.errors.endDate && props.hasSubmitted"
        :disabled="props.disabled"
      />
      <label for="endDate" class="font-poppins text-role-label"
        >End Date and Time <span class="text-semantic-error">*</span></label
      >
    </AppFloatLabel>
    <small
      v-if="props.errors.endDate && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.endDate }}
    </small>
  </div>

  <div>
    <AppFloatLabel variant="on">
      <AppSelect
        id="status"
        v-model="status"
        :options="props.statusOptions"
        option-label="label"
        option-value="value"
        class="w-full"
        :class="{ '!border-red-500': props.errors.status && props.hasSubmitted }"
      />
      <label for="status" class="font-poppins text-role-label"
        >Status <span class="text-semantic-error">*</span></label
      >
    </AppFloatLabel>
    <small
      v-if="props.errors.status && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.status }}
    </small>
  </div>

  <div>
    <AppFloatLabel variant="on">
      <AppInputText
        id="venue"
        v-model="venue"
        class="w-full"
        :class="{ '!border-red-500': props.errors.venue && props.hasSubmitted }"
        :disabled="props.disabled"
      />
      <label for="venue" class="font-poppins text-role-label"
        >Venue <span class="text-semantic-error">*</span></label
      >
    </AppFloatLabel>
    <small
      v-if="props.errors.venue && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.venue }}
    </small>
  </div>

  <div class="md:col-span-2">
    <label
      for="description"
      class="mb-2 font-poppins text-role-label font-semibold text-neutral-text"
    >
      Event Description <span class="text-semantic-error">*</span>
    </label>
    <AppEditor
      id="description"
      v-model="description"
      class="w-full"
      :class="{ '!border-red-500': props.errors.description && props.hasSubmitted }"
      editor-style="height: 150px"
    />
    <small
      v-if="props.errors.description && props.hasSubmitted"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ props.errors.description }}
    </small>
  </div>
</template>
