<script setup lang="ts">
import { AppDialog, DialogFooter } from '@/shared/components'
import EventForm from './EventForm.vue'
import type { EventFormData, EventFormPayload } from '@/modules/events/types/event.types'
import { ref } from 'vue'

defineProps<{
  visible: boolean
  formMode: 'create' | 'edit'
  eventTypeId: string
  committeeId: string
  selectedEvent: EventFormData | null
  isCommitteeActive?: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  submit: [payload: EventFormPayload]
  triggerSubmit: []
}>()

const eventFormRef = ref<InstanceType<typeof EventForm> | null>(null)

defineExpose({ onSubmit: () => eventFormRef.value?.onSubmit?.() })
</script>

<template>
  <AppDialog
    class="m-4"
    :visible="visible"
    :header="formMode === 'create' ? 'Create Event' : 'Edit Event'"
    :style="{ width: '50rem' }"
    modal
    @update:visible="emit('update:visible', $event)"
  >
    <EventForm
      ref="eventFormRef"
      :eventTypeId="eventTypeId"
      :committeeId="committeeId"
      :mode="formMode"
      :initialData="formMode === 'edit' ? selectedEvent : null"
      @submit="emit('submit', $event)"
      @cancel="emit('update:visible', false)"
      :isCommitteeActive="isCommitteeActive"
    />
    <template #footer>
      <DialogFooter @cancel="emit('update:visible', false)" @submit="emit('triggerSubmit')" />
    </template>
  </AppDialog>
</template>
