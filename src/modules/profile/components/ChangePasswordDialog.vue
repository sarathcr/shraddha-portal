<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppAlert, AppDialog, AppPassword, DialogFooter } from '@/shared/components'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'submit', payload: { currentPass: string; newPass: string; confirmPass: string }): void
  (e: 'cancel'): void
}>()

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')

watch(
  () => props.visible,
  (isOpen) => {
    if (isOpen) {
      currentPassword.value = ''
      newPassword.value = ''
      confirmPassword.value = ''
      errorMessage.value = ''
    }
  },
)

const handleCancel = () => {
  emit('update:visible', false)
  emit('cancel')
}

const handleSubmit = () => {
  if (!currentPassword.value.trim()) {
    errorMessage.value = 'Current password is required.'
    return
  }

  if (newPassword.value.length < 6) {
    errorMessage.value = 'New password must be at least 6 characters long.'
    return
  }

  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'New password and confirm password do not match.'
    return
  }

  errorMessage.value = ''
  emit('submit', {
    currentPass: currentPassword.value,
    newPass: newPassword.value,
    confirmPass: confirmPassword.value,
  })
}
</script>

<template>
  <AppDialog
    :visible="visible"
    @update:visible="emit('update:visible', $event)"
    header="Update Password"
    :modal="true"
    :style="{ width: 'min(28rem, calc(100vw - 2rem))' }"
    :closable="true"
    @hide="handleCancel"
  >
    <div class="flex flex-col gap-shr-lg py-shr-sm font-poppins">
      <AppAlert v-if="errorMessage" tone="error" :message="errorMessage" />

      <!-- Current Password -->
      <div class="flex flex-col gap-shr-xs">
        <label for="current-password" class="text-role-label font-medium text-neutral-text">
          Current Password <span class="text-semantic-error" aria-hidden="true">*</span>
        </label>
        <AppPassword
          inputId="current-password"
          v-model="currentPassword"
          :feedback="false"
          toggleMask
          fluid
          class="w-full"
          inputClass="w-full text-role-body"
          placeholder="Enter current password"
        />
      </div>

      <!-- New Password -->
      <div class="flex flex-col gap-shr-xs">
        <label for="new-password" class="text-role-label font-medium text-neutral-text">
          New Password <span class="text-semantic-error" aria-hidden="true">*</span>
        </label>
        <AppPassword
          inputId="new-password"
          v-model="newPassword"
          toggleMask
          fluid
          class="w-full"
          inputClass="w-full text-role-body"
          placeholder="Enter new password (min. 6 chars)"
        />
      </div>

      <!-- Confirm New Password -->
      <div class="flex flex-col gap-shr-xs">
        <label for="confirm-password" class="text-role-label font-medium text-neutral-text">
          Confirm New Password <span class="text-semantic-error" aria-hidden="true">*</span>
        </label>
        <AppPassword
          inputId="confirm-password"
          v-model="confirmPassword"
          :feedback="false"
          toggleMask
          fluid
          class="w-full"
          inputClass="w-full text-role-body"
          placeholder="Re-enter new password"
        />
      </div>
    </div>

    <template #footer>
      <DialogFooter @cancel="handleCancel" @submit="handleSubmit" />
    </template>
  </AppDialog>
</template>
