<script setup lang="ts">
import AppButton from './AppButton.vue'
import AppDialog from './AppDialog.vue'

withDefaults(
  defineProps<{
    visible: boolean
    title?: string
    message?: string
    confirmLabel?: string
    cancelLabel?: string
    confirmVariant?: 'primary' | 'secondary' | 'danger'
    icon?: string
    iconClass?: string
    loading?: boolean
    width?: string
  }>(),
  {
    title: 'Confirm Deletion',
    message: 'Are you sure you want to proceed?',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    confirmVariant: 'danger',
    icon: 'pi pi-exclamation-triangle',
    iconClass: 'text-red-600 text-shr-3xl',
    loading: false,
    width: '30rem',
  },
)

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

const onCancel = (): void => {
  emit('update:visible', false)
  emit('cancel')
}

const onConfirm = (): void => {
  emit('confirm')
}
// The close icon and Escape only ask to hide, so they must cancel: a parent that listens for
// `cancel` alone would otherwise leave the dialog open
const onUpdateVisible = (val: boolean): void => {
  if (val) emit('update:visible', true)
  else onCancel()
}
</script>

<template>
  <AppDialog
    :draggable="false"
    :visible="visible"
    :header="title"
    :style="{ width }"
    modal
    @update:visible="onUpdateVisible"
  >
    <div class="flex items-center gap-4">
      <i :class="[icon, iconClass]" />
      <span class="text-neutral-text-secondary font-poppins text-role-body leading-relaxed">{{
        message
      }}</span>
    </div>
    <template #footer>
      <AppButton :label="cancelLabel" variant="secondary" @click="onCancel" />
      <AppButton
        :label="confirmLabel"
        :variant="confirmVariant"
        :loading="loading"
        @click="onConfirm"
      />
    </template>
  </AppDialog>
</template>
