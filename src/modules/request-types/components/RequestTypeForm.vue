<script setup lang="ts">
import { computed, watch } from 'vue'
import { useForm } from 'vee-validate'
import {
  AppFloatLabel,
  AppInputText,
  AppTextarea,
  AppToggleSwitch,
  FormGrid,
} from '@/shared/components'
import { requestTypeSchema } from '../schemas/requestTypeSchema'
import type { RequestType, RequestTypePayload } from '../types/requestType.types'

const props = defineProps<{
  initialData?: RequestType | null
  saving?: boolean
  serverError?: string | null
}>()

const emit = defineEmits<{
  (e: 'submit', payload: RequestTypePayload): void
}>()

const defaults = (): RequestTypePayload => ({
  name: props.initialData?.name ?? '',
  description: props.initialData?.description ?? '',
  requiresEventLogistics: props.initialData?.requiresEventLogistics ?? false,
  isActive: props.initialData?.isActive ?? true,
})

const { handleSubmit, errors, defineField, resetForm } = useForm<RequestTypePayload>({
  validationSchema: requestTypeSchema,
  initialValues: defaults(),
})

const [name] = defineField('name')
const [description] = defineField('description')
const [requiresEventLogistics] = defineField('requiresEventLogistics')
const [isActive] = defineField('isActive')

const nameError = computed(() => errors.value.name ?? props.serverError ?? '')

watch(
  () => props.initialData,
  () => resetForm({ values: defaults() }),
)

const submitForm = handleSubmit((values) => {
  emit('submit', {
    name: values.name.trim(),
    description: values.description?.trim() || null,
    requiresEventLogistics: values.requiresEventLogistics,
    isActive: values.isActive,
  })
})

const onSubmit = (): Promise<void> => submitForm()

defineExpose({ onSubmit })
</script>

<template>
  <form class="pt-2" @submit.prevent="onSubmit">
    <fieldset :disabled="saving" class="min-w-0 border-0 p-0">
      <FormGrid>
        <div class="md:col-span-2">
          <AppFloatLabel variant="on">
            <AppInputText id="rt-name" v-model="name" class="w-full" :invalid="!!nameError" />
            <label for="rt-name">Name <span class="text-semantic-error">*</span></label>
          </AppFloatLabel>
          <small class="text-red-500">{{ nameError }}</small>
        </div>
        <div class="md:col-span-2">
          <AppFloatLabel variant="on">
            <AppTextarea
              id="rt-description"
              v-model="description"
              rows="4"
              class="block w-full"
              :invalid="!!errors.description"
            />
            <label for="rt-description">Description</label>
          </AppFloatLabel>
          <small class="text-red-500">{{ errors.description }}</small>
        </div>
        <div>
          <div><label for="rt-logistics">Scheduled Event</label></div>
          <AppToggleSwitch v-model="requiresEventLogistics" input-id="rt-logistics" />
        </div>
        <div>
          <div><label for="rt-active">Status</label></div>
          <AppToggleSwitch v-model="isActive" input-id="rt-active" />
        </div>
      </FormGrid>
    </fieldset>
  </form>
</template>
