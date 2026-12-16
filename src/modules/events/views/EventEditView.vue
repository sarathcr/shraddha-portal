<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { AppAlert, AppButton, AppToast, DetailViewSkeleton, PageLayout } from '@/shared/components'
import EventForm from '@/modules/events/components/EventForm.vue'
import { useEventEdit } from '@/modules/events/composables/useEventEdit'

const route = useRoute()
const eventId = String(route.params.id || '')
const detailPath = `/events/${encodeURIComponent(eventId)}`

const { initialData, isLoading, loadError, isSubmitting, loadEvent, onSubmit, onCancel } =
  useEventEdit(eventId)

const eventFormRef = ref<InstanceType<typeof EventForm> | null>(null)

const triggerSubmit = (): void => {
  eventFormRef.value?.onSubmit?.()
}

onMounted(() => void loadEvent())
</script>

<template>
  <PageLayout title="Edit Event" back-label="Back to Event Details" :back-to="detailPath">
    <AppToast />

    <DetailViewSkeleton v-if="isLoading" data-testid="event-edit-loading" />

    <AppAlert
      v-else-if="loadError"
      tone="error"
      title="Unable to Edit Event"
      :message="loadError"
      data-testid="event-edit-error"
    >
      <template #actions>
        <AppButton label="Back to Event" variant="primary" size="small" @click="onCancel" />
      </template>
    </AppAlert>

    <template v-else>
      <EventForm
        ref="eventFormRef"
        mode="edit"
        :initial-data="initialData"
        :committee-id="initialData?.committeeId ?? ''"
        :disabled="isSubmitting"
        @submit="onSubmit"
      />

      <div class="mt-6 flex justify-end gap-3">
        <AppButton
          data-testid="cancel-event-edit-btn"
          label="Cancel"
          variant="secondary"
          :disabled="isSubmitting"
          @click="onCancel"
        />
        <AppButton
          data-testid="save-event-edit-btn"
          label="Save Changes"
          icon="pi pi-save"
          variant="primary"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          @click="triggerSubmit"
        />
      </div>
    </template>
  </PageLayout>
</template>
