<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { AppButton, AppToast, PageLayout } from '@/shared/components'
import EventForm from '@/modules/events/components/EventForm.vue'
import { useEventCreate } from '@/modules/events/composables/useEventCreate'

const { selectedCommitteeId, loadCommittees, isSubmitting, onSubmit, onCancel } = useEventCreate()

const eventFormRef = ref<InstanceType<typeof EventForm> | null>(null)

const triggerSubmit = (): void => {
  eventFormRef.value?.onSubmit?.()
}

onMounted(() => void loadCommittees())
</script>

<template>
  <PageLayout title="Create Event" back-label="Back to Events" back-to="/events">
    <AppToast />

    <EventForm
      ref="eventFormRef"
      mode="create"
      :committee-id="selectedCommitteeId"
      :disabled="isSubmitting"
      @submit="onSubmit"
    />

    <div class="mt-6 flex justify-end gap-3">
      <AppButton
        data-testid="cancel-event-create-btn"
        label="Cancel"
        variant="secondary"
        :disabled="isSubmitting"
        @click="onCancel"
      />
      <AppButton
        data-testid="save-event-create-btn"
        label="Create Event"
        icon="pi pi-check"
        variant="primary"
        :loading="isSubmitting"
        :disabled="isSubmitting"
        @click="triggerSubmit"
      />
    </div>
  </PageLayout>
</template>
