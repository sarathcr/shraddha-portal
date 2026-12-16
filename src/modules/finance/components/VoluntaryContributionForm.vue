<script setup lang="ts">
import { useField, useForm } from 'vee-validate'
import * as yup from 'yup'
import { AppFloatLabel, AppInputText, AppTextarea } from '@/shared/components'

export interface VoluntaryContributionFormValues {
  name: string
  description: string
}

const props = defineProps<{ initialData?: VoluntaryContributionFormValues | null }>()

const emit = defineEmits<{ (e: 'submit', values: VoluntaryContributionFormValues): void }>()

const schema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Name is required.')
    .max(100, 'Name must be at most 100 characters.'),
  description: yup.string().max(500, 'Description must be at most 500 characters.'),
})

const { handleSubmit, errors, setErrors } = useForm<VoluntaryContributionFormValues>({
  validationSchema: schema,
  initialValues: {
    name: props.initialData?.name ?? '',
    description: props.initialData?.description ?? '',
  },
})
const { value: name } = useField<string>('name')
const { value: description } = useField<string>('description')

const onSubmit = handleSubmit(
  (values) =>
    emit('submit', { name: values.name.trim(), description: (values.description ?? '').trim() }),
  ({ errors: submitErrors }) => setErrors(submitErrors),
)

/** Shows API field errors, e.g. a duplicate name in the committee */
const setFieldErrors = (fieldErrors: Record<string, string>): void => {
  setErrors(fieldErrors as Partial<Record<keyof VoluntaryContributionFormValues, string>>)
}

defineExpose({ onSubmit, setFieldErrors })
</script>

<template>
  <form class="flex flex-col gap-shr-md pt-shr-xs" @submit.prevent="onSubmit">
    <div>
      <AppFloatLabel variant="on">
        <AppInputText
          id="voluntaryName"
          v-model="name"
          class="w-full"
          :invalid="Boolean(errors.name)"
        />
        <label for="voluntaryName">Name</label>
      </AppFloatLabel>
      <small v-if="errors.name" class="text-semantic-error">{{ errors.name }}</small>
    </div>
    <div>
      <AppFloatLabel variant="on">
        <AppTextarea
          id="voluntaryDescription"
          v-model="description"
          rows="4"
          class="w-full"
          :invalid="Boolean(errors.description)"
        />
        <label for="voluntaryDescription">Description</label>
      </AppFloatLabel>
      <small v-if="errors.description" class="text-semantic-error">{{ errors.description }}</small>
    </div>
  </form>
</template>
