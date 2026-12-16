<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  AppFloatLabel,
  AppInputText,
  AppTextarea,
  AppToggleSwitch,
  DialogFooter,
  FormGrid,
} from '@/shared/components'
import { useForm, useField } from 'vee-validate'
import { eventTypeSchema } from '@/modules/events/schemas/eventTypeSchema'
import type { EventType } from '@/modules/events/types/eventType.model'
import { useEventType } from '../composables/useEventType'

const props = defineProps<{
  initialData?: EventType
  mode?: 'create' | 'edit'
}>()

const { addEventType, handleeditEventType } = useEventType()

const emit = defineEmits<{
  (e: 'submit', payload: EventType): void
  (e: 'cancel'): void
}>()

const { handleSubmit, errors, resetForm, setValues } = useForm<EventType>({
  validationSchema: eventTypeSchema,
  initialValues: props.initialData
    ? {
        eventTypeName: props.initialData.eventTypeName ?? props.initialData.name ?? '',
        description: props.initialData.description ?? '',
        isCustom: Boolean(props.initialData.isCustom),
      }
    : {
        eventTypeName: '',
        description: '',
        isCustom: false,
      },
})

const { value: eventTypeName } = useField<string>('eventTypeName')
const { value: description } = useField<string>('description')
const { value: isCustom } = useField<boolean>('isCustom')

const isSaving = ref(false)

defineExpose({
  resetForm,
  setFormValues: setValues,
})

const onSubmit = handleSubmit(async (values) => {
  if (isSaving.value) return
  isSaving.value = true

  try {
    const payload: EventType = {
      id: props.initialData?.id ?? '',
      name: values.eventTypeName,
      eventTypeName: values.eventTypeName,
      description: values.description ?? '',
      isCustom: Boolean(values.isCustom),
    }

    if (props.mode === 'edit') {
      const response = await handleeditEventType(payload)
      if (response) emit('submit', payload)
      return
    }

    const response = await addEventType(payload)
    if (response) emit('submit', payload)
  } finally {
    isSaving.value = false
  }
})
const onCancel = (): void => {
  emit('cancel')
  resetForm()
}

watch(
  () => props.initialData,
  (newVal) => {
    if (newVal) {
      setValues({
        eventTypeName: newVal.eventTypeName ?? newVal.name ?? '',
        description: newVal.description ?? '',
        isCustom: Boolean(newVal.isCustom),
      })
    } else resetForm()
  },
  { deep: true },
)
</script>
<template>
  <form @submit.prevent="onSubmit" class="pt-2">
    <FormGrid class="!grid-cols-1">
      <div class="mb-2">
        <AppFloatLabel variant="on">
          <AppInputText
            id="eventTypeName"
            v-model="eventTypeName"
            class="w-full"
            :class="{ '!border-red-500': errors.eventTypeName }"
          />
          <label for="eventTypeName">Event Type Name <span class="text-red-500">*</span></label>
        </AppFloatLabel>
        <small class="text-red-500">{{ errors.eventTypeName }}</small>
      </div>

      <div class="mb-2">
        <AppFloatLabel variant="on">
          <AppTextarea
            id="description"
            v-model="description"
            rows="4"
            class="w-full"
            :class="{ '!border-red-500': errors.description }"
          />
          <label for="description">Event Type Description</label>
        </AppFloatLabel>
        <small class="text-red-500 leading-none">{{ errors.description }}</small>
      </div>

      <div class="mb-2 flex items-center gap-3">
        <AppToggleSwitch v-model="isCustom" inputId="event-type-is-custom" />
        <label
          for="event-type-is-custom"
          class="font-poppins text-role-label font-medium text-neutral-text"
        >
          Approved Request
        </label>
      </div>

      <div v-if="isCustom" class="mb-2 rounded-md bg-brand-primary-light px-3 py-2">
        <p class="font-poppins text-role-caption text-brand-primary">
          An approved request must be selected when creating an event using this event type.
        </p>
      </div>
    </FormGrid>
    <DialogFooter
      submitType="submit"
      :saveLoading="isSaving"
      :saveDisabled="isSaving"
      @cancel="onCancel"
    />
  </form>
</template>
