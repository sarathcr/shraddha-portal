<script setup lang="ts">
import { watch } from 'vue'
import {
  AppDatePicker,
  AppFloatLabel,
  AppInputText,
  AppMultiSelect,
  AppSelect,
  AppSkeleton,
  AppToggleSwitch,
  FormGrid,
} from '@/shared/components'
import { useForm, useField } from 'vee-validate'
import { userSchema } from '@/modules/roles/schemas/userSchema'
import type { OptionItem, User } from '@/modules/roles/types/user.types'

interface UserFormValues {
  name: string
  employeeId: string
  dob: Date | null
  email: string
  team: string
  designation: string
  status: boolean
  roles: string[]
}

const props = defineProps<{
  teams: OptionItem[]
  roles?: OptionItem[]
  initialData?: Omit<User, 'id'>
  isLoading: boolean
  /** Shows a skeleton in place of the fields while teams/roles are still loading */
  showSkeleton?: boolean
  statusDisabled?: boolean
  /** Users editing their own record cannot change their own roles or status */
  editingSelf?: boolean
}>()

const emit = defineEmits<{
  (e: 'submit', payload: User): void
  (e: 'cancel'): void
}>()

const { handleSubmit, errors, resetForm, setFieldValue } = useForm<UserFormValues>({
  validationSchema: userSchema,
  initialValues: {
    status: true,
    roles: [],
  },
})

const { value: name } = useField<string>('name')
const { value: employeeId } = useField<string>('employeeId')
const { value: dob } = useField<Date | null>('dob')
const { value: email } = useField<string>('email')
const { value: team } = useField<string>('team')
const { value: designation } = useField<string>('designation')
const { value: status } = useField<boolean>('status')
const { value: selectedRoles } = useField<string[]>('roles')

/** Accepts a Date, an ISO string, or a "DD-MM-YYYY" string */
const parseDob = (dob: unknown): Date | null => {
  if (dob instanceof Date) return dob
  if (typeof dob !== 'string' || !dob) return null
  const isIso = dob.includes('T') || /^\d{4}-\d{2}-\d{2}$/.test(dob)
  return new Date(isIso ? dob : dob.split('-').reverse().join('-'))
}

watch(
  () => props.initialData,
  (newVal) => {
    if (newVal) {
      setFieldValue('dob', parseDob(newVal.dob))
      setFieldValue('name', newVal.name as string)
      setFieldValue('employeeId', newVal.employeeId as string)
      setFieldValue('email', newVal.email as string)
      setFieldValue('team', newVal.team as string)
      setFieldValue('designation', newVal.designation ?? '')
      // The backend sends the user's status as `isActive`; `status` is only a legacy fallback.
      setFieldValue(
        'status',
        newVal.isActive ?? (typeof newVal.status === 'boolean' ? newVal.status : true),
      )
      setFieldValue(
        'roles',
        Array.isArray(newVal.roles)
          ? newVal.roles
              .map((role) =>
                typeof role === 'string' ? role : ((role as { roleId?: string }).roleId ?? ''),
              )
              .filter(Boolean)
          : [],
      )
    }
  },
  { immediate: true },
)

const onSubmit = handleSubmit((values) => {
  const selectedTeam = props.teams.find((t) => t.value === values.team)

  const payload: User = {
    name: values.name?.trim() || '',
    employeeId: values.employeeId?.trim() || '',
    email: values.email?.trim() || '',
    designation: values.designation?.trim() || '',
    dob: values.dob,
    teamId: selectedTeam ? String(selectedTeam.value) : '',
    isActive: values.status,
    roles: values.roles,
  }

  emit('submit', payload)
})
defineExpose({ resetForm, onSubmit })
</script>

<template>
  <div v-if="props.showSkeleton" class="pt-2" aria-busy="true" data-testid="user-form-skeleton">
    <FormGrid>
      <div v-for="i in 7" :key="i" class="mb-2">
        <AppSkeleton height="2.5rem" borderRadius="6px" />
      </div>
    </FormGrid>
  </div>
  <form v-show="!props.showSkeleton" @submit.prevent="onSubmit" class="pt-2">
    <fieldset :disabled="props.isLoading" class="min-w-0 border-0 p-0">
      <FormGrid>
        <div class="mb-2">
          <AppFloatLabel variant="on"
            ><AppInputText
              id="username"
              v-model="name"
              class="w-full"
              :class="{ 'border-red-500!': errors.name }"
            />
            <label for="username"
              >User Name <span class="text-semantic-error">*</span></label
            ></AppFloatLabel
          >

          <small class="text-red-500">{{ errors.name }}</small>
        </div>
        <div class="mb-2">
          <AppFloatLabel variant="on">
            <AppDatePicker
              v-model="dob"
              showIcon
              fluid
              iconDisplay="input"
              id="dob"
              class="w-full"
              :class="{
                'w-full [&>input]:border [&>input]:rounded-md [&>input]:border-red-500!':
                  errors.dob,
                'w-full [&>input]:border [&>input]:rounded-md': !errors.dob,
              }"
              dateFormat="dd/mm/yy"
            />

            <label for="dob"
              >Date of birth <span class="text-semantic-error">*</span></label
            ></AppFloatLabel
          >

          <small class="text-red-500">{{ errors.dob }}</small>
        </div>

        <div v-if="props.roles?.length" class="mb-2 min-w-0">
          <AppFloatLabel variant="on">
            <AppMultiSelect
              v-model="selectedRoles"
              inputId="user-roles"
              :disabled="props.editingSelf"
              :options="props.roles"
              optionLabel="label"
              optionValue="value"
              filter
              filterPlaceholder="Search roles"
              resetFilterOnHide
              class="w-full"
            />
            <label for="user-roles">Roles</label>
          </AppFloatLabel>
        </div>

        <div class="mb-2">
          <AppFloatLabel variant="on"
            ><AppInputText
              id="employeeId"
              v-model="employeeId"
              class="w-full"
              :class="{ 'border-red-500!': errors.employeeId }"
            />
            <label for="employeeId"
              >Employee ID <span class="text-semantic-error">*</span></label
            ></AppFloatLabel
          >

          <small class="text-red-500">{{ errors.employeeId }}</small>
        </div>

        <div class="mb-2">
          <AppFloatLabel variant="on"
            ><AppInputText
              id="email"
              v-model="email"
              class="w-full"
              :class="{ 'border-red-500!': errors.email }"
            />

            <label for="email"
              >Email <span class="text-semantic-error">*</span></label
            ></AppFloatLabel
          >

          <small class="text-red-500">{{ errors.email }}</small>
        </div>

        <div class="mb-2">
          <AppFloatLabel variant="on">
            <AppSelect
              id="team"
              filter
              v-model="team"
              :options="props.teams"
              optionLabel="label"
              optionValue="value"
              class="w-full"
              :class="{ 'border-red-500!': errors.team }"
            />
            <label for="team">Team <span class="text-semantic-error">*</span></label>
          </AppFloatLabel>

          <small class="text-red-500">{{ errors.team }}</small>
        </div>

        <div class="mb-2">
          <AppFloatLabel variant="on">
            <AppInputText id="designation" v-model="designation" class="w-full" />
            <label for="designation">Designation</label>
          </AppFloatLabel>
        </div>

        <div class="mb-2">
          <div>
            <label for="status">Status</label>
          </div>
          <AppToggleSwitch
            v-model="status"
            :disabled="props.statusDisabled || props.editingSelf"
            :class="{ 'p-invalid': errors.status }"
          />
          <small v-if="errors.status" class="text-red-500">
            {{ errors.status }}
          </small>
        </div>
      </FormGrid>
    </fieldset>
  </form>
</template>
