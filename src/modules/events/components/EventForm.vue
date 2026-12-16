<script setup lang="ts">
import { useForm, useField } from 'vee-validate'
import * as yup from 'yup'
import { computed, ref, watch, type PropType } from 'vue'
import { FormGrid, SectionCard } from '@/shared/components'
import { eventFormSchema } from '@/modules/events/schemas/eventSchema'
import type {
  EventFormPayload,
  EventFormData,
  EventStatus,
} from '@/modules/events/types/event.types'
import { useEventForm } from '../composables/useEventForm'
import { useEventTypes } from '@/modules/events/composables/useEventTypes'
import { buildEventFormPayload } from '@/modules/events/utils/buildEventFormPayload'
import EventBasicFields from './EventBasicFields.vue'
import EventIdentityImageField from './EventIdentityImageField.vue'
import EventScheduleFields from './EventScheduleFields.vue'

const props = defineProps({
  initialData: { type: Object as PropType<EventFormData | null>, default: null },
  eventTypeId: { type: String, default: '' },
  mode: { type: String as PropType<'create' | 'edit'>, default: 'create' },
  committeeId: { type: String, default: '' },
  isCommitteeActive: { type: Boolean, default: true },
  /** True while the page saves the event (and uploads its image) */
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits<{ submit: [payload: EventFormPayload]; cancel: [] }>()

const identityPreview = ref(props.initialData?.imageUrl ?? '')
const identityRemoved = ref(false)
const identityFile = ref<File | null>(null)
const hasSubmitted = ref(false)
const submitErrors = ref<Partial<Record<keyof EventFormData, string>>>({})

const formatTime = (date: Date): string =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

const combineDateAndTime = (date: Date | null, time?: string): Date | null => {
  if (!(date instanceof Date) || !time) return date
  const [hours, minutes] = time.split(':').map(Number)
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return date
  const combined = new Date(date)
  combined.setHours(hours, minutes, 0, 0)
  return combined
}

const initialFormData = props.initialData
  ? {
      ...props.initialData,
      startDate: combineDateAndTime(props.initialData.startDate, props.initialData.startTime),
      endDate: combineDateAndTime(props.initialData.endDate, props.initialData.endTime),
    }
  : {
      name: '',
      description: '',
      committeeId: props.committeeId,
      eventTypeId: props.eventTypeId,
      requestId: '',
      startTime: '',
      endTime: '',
      venue: '',
      startDate: null,
      endDate: null,
      status: '' as const,
    }

const { handleSubmit, setFieldValue, setFieldError, setErrors } = useForm<EventFormData>({
  initialValues: initialFormData,
  validateOnMount: false,
})
const fieldOptions = { validateOnValueUpdate: false, validateOnMount: false }
const { value: name } = useField<string>('name', undefined, fieldOptions)
const { value: description } = useField<string>('description', undefined, fieldOptions)
const { value: selectedEventTypeId } = useField<string>('eventTypeId', undefined, fieldOptions)
const { value: requestId } = useField<string>('requestId', undefined, fieldOptions)
const { value: startTime } = useField<string>('startTime', undefined, fieldOptions)
const { value: endTime } = useField<string>('endTime', undefined, fieldOptions)
const { value: venue } = useField<string>('venue', undefined, fieldOptions)
const { value: startDate } = useField<Date | null>('startDate', undefined, fieldOptions)
const { value: endDate } = useField<Date | null>('endDate', undefined, fieldOptions)
const { value: status } = useField<EventStatus | ''>('status', undefined, fieldOptions)

const todayStart = computed(() => new Date(new Date().setHours(0, 0, 0, 0)))
const endDateMin = computed(() =>
  startDate.value instanceof Date
    ? new Date(startDate.value.getFullYear(), startDate.value.getMonth(), startDate.value.getDate())
    : todayStart.value,
)

const { eventTypes } = useEventTypes()
const {
  approvedRequests,
  approvedRequestsLoading,
  approvedRequestsError,
  loadApprovedRequests,
  isCustomEventType,
  isRequestBackedEventType,
  requestDerivedFieldsLocked,
  handleEventTypeChange,
  applyApprovedRequest,
} = useEventForm({
  eventTypes,
  eventTypeField: selectedEventTypeId,
  requestId,
  initialRequestId: props.initialData?.requestId,
  setFieldValue,
  setFieldError,
})

const statusOptions = computed(() =>
  props.mode === 'create'
    ? ['Pending', 'Scheduled'].map((value) => ({ label: value, value: value as EventStatus }))
    : ['Pending', 'Scheduled', 'Postponed', 'Cancelled', 'Ongoing', 'Completed'].map((value) => ({
        label: value,
        value: value as EventStatus,
      })),
)

const displayErrors = computed(() => (hasSubmitted.value ? submitErrors.value : {}))
const setSubmitError = (field: keyof EventFormData, message: string): void => {
  submitErrors.value = { ...submitErrors.value, [field]: message }
}

const onSubmit = handleSubmit(async (values) => {
  hasSubmitted.value = true
  submitErrors.value = {}
  setErrors({})
  try {
    await eventFormSchema.validate(values, { abortEarly: false })
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      error.inner.forEach((item) => {
        if (item.path) setSubmitError(item.path as keyof EventFormData, item.message)
      })
    }
    return
  }
  if (props.mode === 'create' && !props.committeeId)
    return setSubmitError('committeeId', 'Select an available committee')
  if (props.mode === 'create' && !props.isCommitteeActive)
    return setSubmitError('committeeId', 'Events cannot be created for an inactive committee.')
  if (isCustomEventType.value && !values.requestId)
    return setSubmitError('requestId', 'Select an approved request')

  const selectedRequest = approvedRequests.value.find((request) => request.id === values.requestId)
  emit(
    'submit',
    buildEventFormPayload(
      {
        ...values,
        imageUrl: identityPreview.value || undefined,
        removeIdentityImage: identityRemoved.value,
      },
      isCustomEventType.value,
      selectedRequest,
      props.mode,
      props.committeeId,
    ),
  )
})

watch(selectedEventTypeId, (value) => {
  hasSubmitted.value = false
  submitErrors.value = {}
  handleEventTypeChange(value)
})
watch(
  [
    name,
    description,
    selectedEventTypeId,
    requestId,
    startTime,
    endTime,
    venue,
    startDate,
    endDate,
    status,
  ],
  () => {
    hasSubmitted.value = false
    submitErrors.value = {}
  },
)
watch(requestId, (value) => {
  if (value && isCustomEventType.value) applyApprovedRequest(value)
})
watch(startDate, (date) => {
  if (!(date instanceof Date)) return
  setFieldValue('startTime', formatTime(date))
  if (endDate.value instanceof Date && endDate.value.getTime() < date.getTime()) {
    setFieldValue('endDate', new Date(date))
    setFieldValue('endTime', formatTime(date))
  }
})
watch(endDate, (date) => setFieldValue('endTime', date instanceof Date ? formatTime(date) : ''))
watch(
  () => props.committeeId,
  (value) => {
    if (props.mode === 'create') setFieldValue('committeeId', value)
  },
)
watch(
  () => props.initialData,
  (initial) => {
    if (!initial || props.mode !== 'edit') return
    setFieldValue('name', initial.name)
    setFieldValue('description', initial.description)
    setFieldValue('committeeId', initial.committeeId)
    setFieldValue('eventTypeId', initial.eventTypeId)
    setFieldValue('requestId', initial.requestId ?? '')
    setFieldValue('venue', initial.venue ?? '')
    setFieldValue('status', initial.status)
    setFieldValue('startDate', combineDateAndTime(initial.startDate, initial.startTime))
    setFieldValue('endDate', combineDateAndTime(initial.endDate, initial.endTime))
    identityPreview.value = initial.imageUrl ?? ''
    identityFile.value = null
    identityRemoved.value = false
  },
  { immediate: true },
)

const getSelectedRequest = (id: unknown) =>
  approvedRequests.value.find((request) => request.id === String(id ?? ''))
defineExpose({ onSubmit })
</script>

<template>
  <SectionCard>
    <form @submit.prevent="onSubmit">
      <FormGrid>
        <EventIdentityImageField
          v-model:preview="identityPreview"
          v-model:removed="identityRemoved"
          :name="name"
          :image-url="identityPreview"
          :disabled="props.disabled"
          @file-changed="identityFile = $event"
        />
        <EventBasicFields
          v-model:name="name"
          v-model:event-type-id="selectedEventTypeId"
          v-model:request-id="requestId"
          :errors="displayErrors"
          :has-submitted="hasSubmitted"
          :event-types="eventTypes"
          :approved-requests="approvedRequests"
          :approved-requests-loading="approvedRequestsLoading"
          :approved-requests-error="approvedRequestsError"
          :is-request-backed="isRequestBackedEventType"
          :is-custom-event-type="isCustomEventType"
          :get-selected-request="getSelectedRequest"
          :on-retry-requests="loadApprovedRequests"
        />
        <EventScheduleFields
          v-model:start-date="startDate"
          v-model:end-date="endDate"
          v-model:status="status"
          v-model:venue="venue"
          v-model:description="description"
          :errors="displayErrors"
          :has-submitted="hasSubmitted"
          :disabled="requestDerivedFieldsLocked"
          :status-options="statusOptions"
          :today-start="todayStart"
          :end-date-min="endDateMin"
        />
      </FormGrid>
    </form>
  </SectionCard>
</template>
