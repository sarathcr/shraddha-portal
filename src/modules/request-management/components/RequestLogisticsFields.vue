<script setup lang="ts">
import { computed } from 'vue'
import { AppDatePicker, AppFloatLabel, AppInputText } from '@/shared/components'
import type {
  LogisticsErrors,
  ScheduleField,
} from '@/modules/request-management/utils/validateLogistics'

/** Venue and schedule inputs. Renders as items of the parent `FormGrid`. */
const props = defineProps<{
  errors: LogisticsErrors
  disabled?: boolean
  disallowPast?: boolean
}>()

defineEmits<{ scheduleFocus: [field: ScheduleField] }>()

const venue = defineModel<string>('venue', { required: true })
const startAt = defineModel<Date | null>('startAt', { required: true })
const endAt = defineModel<Date | null>('endAt', { required: true })

// Blocks earlier days in both pickers; validation covers past times and typed input
const minDate = computed(() =>
  props.disallowPast ? new Date(new Date().setHours(0, 0, 0, 0)) : undefined,
)

const schedule = [
  { key: 'startAt', id: 'request-start-input', label: 'Start Date and Time', model: startAt },
  { key: 'endAt', id: 'request-end-input', label: 'End Date and Time', model: endAt },
] as const
</script>

<template>
  <div class="flex min-w-0 flex-col gap-shr-xs md:col-span-2">
    <AppFloatLabel variant="on">
      <AppInputText
        id="request-venue-input"
        v-model="venue"
        data-testid="request-venue-input"
        type="text"
        class="w-full"
        aria-required="true"
        :invalid="!!errors.venue"
        :disabled="disabled"
      />
      <label for="request-venue-input" class="font-poppins text-role-label">
        Venue <span class="text-semantic-error">*</span>
      </label>
    </AppFloatLabel>
    <small
      v-if="errors.venue"
      data-testid="venue-error"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ errors.venue }}
    </small>
  </div>

  <div v-for="field in schedule" :key="field.key" class="flex min-w-0 flex-col gap-shr-xs">
    <AppFloatLabel variant="on">
      <AppDatePicker
        :input-id="field.id"
        :model-value="field.model.value"
        :data-testid="field.id"
        selection-mode="single"
        show-time
        default-midnight
        hour-format="12"
        show-icon
        icon-display="input"
        date-format="dd-mm-yy"
        class="w-full"
        panel-class="!w-80 !min-w-0"
        :invalid="!!errors[field.key]"
        :min-date="minDate"
        :disabled="disabled"
        @focus="$emit('scheduleFocus', field.key)"
        @update:model-value="field.model.value = $event as Date | null"
      />
      <label :for="field.id" class="font-poppins text-role-label">
        {{ field.label }} <span class="text-semantic-error">*</span>
      </label>
    </AppFloatLabel>
    <small
      v-if="errors[field.key]"
      :data-testid="`${field.id}-error`"
      class="font-poppins text-role-caption text-semantic-error"
      role="alert"
    >
      {{ errors[field.key] }}
    </small>
  </div>
</template>
