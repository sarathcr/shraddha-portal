<script setup lang="ts">
import { computed, watch } from 'vue'
import AppFloatLabel from '@/shared/components/AppFloatLabel.vue'
import AppInputText from '@/shared/components/AppInputText.vue'
import AppTextarea from '@/shared/components/AppTextarea.vue'
import AppMultiSelect from '@/shared/components/AppMultiSelect.vue'
import AppSelect from '@/shared/components/AppSelect.vue'
import FormGrid from '@/shared/components/FormGrid.vue'
import { useForm, useField } from 'vee-validate'
import * as yup from 'yup'
import type { FundGroupDto, FundGroupFormPayload } from '../types/fundGroup.types'
import { NO_SELECTABLE_USERS } from '../utils/fundGroupMembership'

/**
 * Create / edit a fund group. Name, Select Users and Coordinator are required; Coordinator only
 * offers the selected users and is cleared when its user is removed.
 */
const props = withDefaults(
  defineProps<{
    users: { label: string; value: string }[]
    initialData?: FundGroupDto | null
    readOnly?: boolean
  }>(),
  {
    readOnly: false,
  },
)

const emit = defineEmits<{
  (e: 'submit', payload: FundGroupFormPayload): void
  (e: 'cancel'): void
}>()

const schema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Name is required.')
    .max(100, 'Name must be at most 100 characters.'),
  description: yup.string().trim().max(500, 'Description must be at most 500 characters.'),
  selectedUsers: yup.array().of(yup.string()).min(1, 'Select at least one user.'),
  coordinatorId: yup
    .string()
    .required('Coordinator is required.')
    .test(
      'coordinator-in-selected-users',
      'Coordinator must be one of the selected users.',
      (value, ctx) =>
        (ctx.parent as { selectedUsers?: string[] }).selectedUsers?.includes(value) ?? false,
    ),
})

const { handleSubmit, errors, resetForm, setValues, setErrors } = useForm<FundGroupFormPayload>({
  validationSchema: schema,
  initialValues: {
    name: '',
    description: '',
    selectedUsers: [],
    coordinatorId: '',
  },
})

const { value: name } = useField<string>('name')
const { value: description } = useField<string>('description')
const { value: selectedUsers } = useField<string[]>('selectedUsers')
const { value: coordinatorId } = useField<string>('coordinatorId')

const coordinatorOptions = computed(() =>
  props.users.filter((user) => selectedUsers.value.includes(user.value)),
)

watch(
  () => props.initialData,
  (value) => {
    if (value)
      setValues({
        id: value.id,
        name: value.name,
        description: value.description,
        selectedUsers: [...value.selectedUsers],
        coordinatorId: value.coordinatorId,
      })
    else resetForm()
  },
  { immediate: true },
)

const onSelectedUsersChange = (nextValue: string[]): void => {
  selectedUsers.value = [...nextValue]
  if (coordinatorId.value && !nextValue.includes(coordinatorId.value)) coordinatorId.value = ''
}

const onSubmit = handleSubmit(
  (values) => {
    emit('submit', {
      id: values.id,
      name: values.name.trim(),
      description: (values.description ?? '').trim(),
      selectedUsers: values.selectedUsers,
      coordinatorId: values.coordinatorId,
    })
  },
  ({ errors: submitErrors }) => setErrors(submitErrors),
)

/** Shows API field errors (e.g. a duplicate name) under their fields */
const setFieldErrors = (fieldErrors: Record<string, string>): void => {
  setErrors(fieldErrors as Partial<Record<keyof FundGroupFormPayload, string>>)
}

defineExpose({ onSubmit, setFieldErrors })
</script>

<template>
  <form @submit.prevent="onSubmit" class="flex flex-col gap-4 pt-2">
    <div class="mb-2">
      <AppFloatLabel variant="on">
        <AppInputText
          id="fundName"
          v-model="name"
          class="w-full"
          :invalid="Boolean(errors.name)"
          :disabled="readOnly"
        />
        <label for="fundName">Name <span class="text-semantic-error">*</span></label>
      </AppFloatLabel>
      <small v-if="errors.name" class="text-red-500">{{ errors.name }}</small>
    </div>

    <div class="mb-2">
      <AppFloatLabel variant="on">
        <AppTextarea
          id="description"
          v-model="description"
          rows="4"
          class="w-full"
          :invalid="Boolean(errors.description)"
          :disabled="readOnly"
        />
        <label for="description">Description</label>
      </AppFloatLabel>
      <small v-if="errors.description" class="text-red-500">{{ errors.description }}</small>
    </div>

    <FormGrid>
      <div class="min-w-0">
        <label for="selectedUsers" class="mb-2 block text-sm font-medium text-slate-700"
          >Select Users <span class="text-semantic-error">*</span></label
        >
        <AppMultiSelect
          id="selectedUsers"
          :modelValue="selectedUsers"
          :options="users"
          optionLabel="label"
          optionValue="value"
          filter
          display="chip"
          placeholder="Select users"
          class="w-full"
          :maxSelectedLabels="3"
          :disabled="readOnly"
          :invalid="Boolean(errors.selectedUsers)"
          @update:modelValue="(value: unknown) => onSelectedUsersChange(value as string[])"
        />
        <small v-if="errors.selectedUsers" class="text-red-500">{{ errors.selectedUsers }}</small>
        <small
          v-else-if="!readOnly && users.length === 0"
          class="text-role-caption text-neutral-text-muted"
          data-testid="no-selectable-users"
          >{{ NO_SELECTABLE_USERS }}</small
        >
      </div>

      <div class="min-w-0">
        <label for="coordinator" class="mb-2 block text-sm font-medium text-slate-700"
          >Coordinator <span class="text-semantic-error">*</span></label
        >
        <AppSelect
          id="coordinator"
          v-model="coordinatorId"
          :options="coordinatorOptions"
          optionLabel="label"
          optionValue="value"
          placeholder="Select coordinator"
          class="w-full"
          :disabled="coordinatorOptions.length === 0 || readOnly"
          :invalid="Boolean(errors.coordinatorId)"
        />
        <small v-if="errors.coordinatorId" class="text-red-500">{{ errors.coordinatorId }}</small>
      </div>
    </FormGrid>
  </form>
</template>
