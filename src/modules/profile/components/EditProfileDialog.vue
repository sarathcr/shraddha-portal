<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppDialog, AppInputText, DialogFooter } from '@/shared/components'
import { formatDateForAPI } from '@/shared/utils/dateUtils'
import type { ProfileEdits } from '../composables/useProfile'
import ProfileDateField from './ProfileDateField.vue'

const props = defineProps<{
  visible: boolean
  initialData: ProfileEdits
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'submit', data: ProfileEdits): void
  (e: 'cancel'): void
}>()

const name = ref('')
const phone = ref('')
const dob = ref<Date | null>(null)
const joinedDate = ref<Date | null>(null)
const nameError = ref('')
const dobError = ref('')
const joinedDateError = ref('')
const maxDate = ref(new Date())

watch(
  () => props.visible,
  (isOpen) => {
    if (isOpen) {
      name.value = props.initialData.name || ''
      phone.value = props.initialData.phone || ''
      dob.value = props.initialData.dob
      joinedDate.value = props.initialData.joinedDate
      nameError.value = dobError.value = joinedDateError.value = ''
      // Read on every opening: a value fixed when the page loaded goes stale after midnight
      maxDate.value = new Date()
    }
  },
  { immediate: true },
)

const handleCancel = () => {
  emit('update:visible', false)
  emit('cancel')
}

/** Compares calendar days, so any time today is accepted */
const futureError = (date: Date | null, label: string): string =>
  date && formatDateForAPI(date) > formatDateForAPI(new Date())
    ? `${label} cannot be in the future.`
    : ''

const validate = (): boolean => {
  nameError.value = name.value.trim() ? '' : 'Full name is required.'
  dobError.value = dob.value
    ? futureError(dob.value, 'Date of birth')
    : 'Date of birth is required.'
  joinedDateError.value = futureError(joinedDate.value, 'Joining date')
  return !nameError.value && !dobError.value && !joinedDateError.value
}

const handleSubmit = () => {
  if (!validate()) return
  emit('submit', {
    name: name.value,
    phone: phone.value,
    dob: dob.value,
    joinedDate: joinedDate.value,
  })
  emit('update:visible', false)
}
</script>

<template>
  <AppDialog
    :visible="visible"
    @update:visible="emit('update:visible', $event)"
    header="Edit Profile Information"
    :modal="true"
    :style="{ width: 'min(32rem, calc(100vw - 2rem))' }"
    :closable="true"
    @hide="handleCancel"
  >
    <div class="flex flex-col gap-shr-lg py-shr-sm font-poppins">
      <!-- Full Name -->
      <div class="flex flex-col gap-shr-xs">
        <label for="profile-name" class="text-role-label font-medium text-neutral-text">
          Full Name <span class="text-semantic-error" aria-hidden="true">*</span>
        </label>
        <AppInputText
          id="profile-name"
          v-model="name"
          placeholder="Enter full name"
          class="w-full text-role-body"
          :invalid="!!nameError"
          :aria-invalid="!!nameError"
          :aria-describedby="nameError ? 'profile-name-error' : undefined"
          aria-required="true"
        />
        <small
          v-if="nameError"
          id="profile-name-error"
          class="text-role-caption text-semantic-error"
        >
          {{ nameError }}
        </small>
      </div>

      <ProfileDateField
        v-model="dob"
        inputId="profile-dob"
        label="Date of Birth"
        placeholder="Select date of birth"
        :maxDate="maxDate"
        :error="dobError"
        required
      />
      <ProfileDateField
        v-model="joinedDate"
        inputId="profile-joined-date"
        label="Joining Date"
        placeholder="Select joining date"
        :maxDate="maxDate"
        :error="joinedDateError"
      />

      <!-- Phone Number -->
      <div class="flex flex-col gap-shr-xs">
        <label for="profile-phone" class="text-role-label font-medium text-neutral-text">
          Phone Number
        </label>
        <AppInputText
          id="profile-phone"
          v-model="phone"
          type="tel"
          autocomplete="tel"
          placeholder="Enter phone number"
          class="w-full text-role-body"
        />
      </div>
    </div>

    <template #footer>
      <DialogFooter @cancel="handleCancel" @submit="handleSubmit" />
    </template>
  </AppDialog>
</template>
