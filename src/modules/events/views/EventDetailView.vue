<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { useRoute, useRouter } from 'vue-router'
import {
  AppAlert,
  AppButton,
  ConfirmDialog,
  DetailViewSkeleton,
  PageLayout,
} from '@/shared/components'
import {
  deleteEvent,
  getCommitteeList,
  getEventById,
} from '@/modules/events/services/event.services'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { useHistory } from '@/shared/composables/useHistory'
import type { Event } from '@/modules/events/types/event.types'
import { getEventTypes } from '@/modules/events/services/eventTypeService'
import EventDetailBanner from '@/modules/events/components/EventDetailBanner.vue'
import EventDetailTabs from '@/modules/events/components/EventDetailTabs.vue'
import { associatedRequestVisible } from '@/modules/events/utils/eventDetailHelpers'

const route = useRoute()
const router = useRouter()
const { canUpdate, canDelete } = useModulePermissions(MODULE_IDS.Events)
const event = ref<Event | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const deleteVisible = ref(false)
const deleting = ref(false)
const selectedTab = ref('overview')

const {
  historyData,
  loading: historyLoading,
  error: historyError,
  loadHistory,
  historyDrawerVisible,
} = useHistory()

const eventId = computed(() => String(route.params.id || ''))

const requestName = ref('')
const eventTypeName = ref('')
const committeeName = ref('')

/** The event only carries the committee's id; show that committee's year instead. */
const committeeYear = async (committeeId: string, fallback: string): Promise<string> => {
  try {
    const matched = (await getCommitteeList()).find((c) => c.id === String(committeeId))
    return matched?.year || matched?.name || fallback
  } catch {
    return fallback
  }
}

const loadEvent = async (): Promise<void> => {
  if (!eventId.value) {
    error.value = 'Event ID is missing.'
    return
  }
  loading.value = true
  error.value = null
  event.value = null
  requestName.value = ''
  eventTypeName.value = ''
  committeeName.value = ''
  try {
    const response = await getEventById(eventId.value)
    if (response.succeeded && response.data) {
      event.value = response.data
      const responseRequestName = response.data.requestName || ''
      requestName.value =
        responseRequestName && responseRequestName !== response.data.requestId
          ? responseRequestName
          : ''
      eventTypeName.value = response.data.eventTypeName || ''
      committeeName.value = response.data.committeeName || ''
      if (response.data.committeeId) {
        committeeName.value = await committeeYear(response.data.committeeId, committeeName.value)
      }

      if (!eventTypeName.value && response.data.eventTypeId) {
        try {
          const eventTypesResponse = await getEventTypes(-1, -1)
          if (eventTypesResponse.succeeded) {
            const matched = (eventTypesResponse.data || []).find(
              (eventType) => eventType.id === String(response.data?.eventTypeId ?? ''),
            )
            eventTypeName.value = matched?.eventTypeName || matched?.name || ''
          }
        } catch {
          eventTypeName.value = ''
        }
      }
    } else error.value = response.message || 'Event not found.'
  } catch (err) {
    console.error('Failed to load event detail', err)
    error.value = 'Unable to load event details.'
  } finally {
    loading.value = false
  }
}

const navigateBack = async (): Promise<void> => {
  await router.push('/events')
}

const openEditEvent = (): void => {
  if (!event.value?.id || event.value.status === 'Completed') return
  void router.push(`/events/${encodeURIComponent(event.value.id)}/edit`)
}

const confirmDeleteEvent = (): void => {
  deleteVisible.value = true
}

const deleteCurrentEvent = async (): Promise<void> => {
  if (!event.value?.id) return
  deleting.value = true
  try {
    await deleteEvent(event.value.id)
    deleteVisible.value = false
    await navigateBack()
  } catch (err) {
    console.error('Failed to delete event', err)
  } finally {
    deleting.value = false
  }
}

watch(selectedTab, (tab) => {
  if (tab !== 'history' || !event.value) return
  historyDrawerVisible.value = false
  void loadHistory('event', event.value.id, {
    kind: 'event',
    name: event.value.name,
    meta: [`Event ID: ${event.value.id}`],
    description: event.value.description || 'No description',
  }).then(() => {
    historyDrawerVisible.value = false
  })
})

watch(eventId, () => {
  selectedTab.value = 'overview'
  void loadEvent()
})

onMounted(() => {
  void loadEvent()
})

const hasAssociatedRequest = computed(() => associatedRequestVisible(event.value))
</script>

<template>
  <div class="event-detail-view flex w-full flex-col">
    <PageLayout
      title="Event Details"
      subtitle="View event information, gallery and history."
      back-label="Back to Events"
      back-to="/events"
    >
      <template v-if="event && !loading && !error" #actions>
        <div class="flex flex-wrap justify-end gap-2">
          <AppButton
            v-if="canUpdate && event.status !== 'Completed'"
            data-testid="edit-event-btn"
            label="Edit"
            icon="pi pi-pencil"
            variant="secondary"
            size="small"
            @click="openEditEvent"
          />
          <AppButton
            v-if="canDelete"
            data-testid="delete-event-btn"
            label="Delete"
            icon="pi pi-trash"
            variant="danger"
            size="small"
            @click="confirmDeleteEvent"
          />
        </div>
      </template>

      <DetailViewSkeleton v-if="loading" data-testid="event-detail-loading" />

      <AppAlert
        v-else-if="error || !event"
        tone="error"
        title="Event Not Found"
        :message="error || 'The requested event could not be retrieved.'"
        data-testid="event-detail-error"
      >
        <template #actions>
          <AppButton label="Go to Events" variant="primary" size="small" @click="navigateBack" />
        </template>
      </AppAlert>

      <div v-else class="flex w-full flex-col gap-shr-lg">
        <!-- Basic details stay in view below the app header while the tabs scroll under them -->
        <div class="detail-sticky">
          <EventDetailBanner :event="event" />
        </div>

        <EventDetailTabs
          :event="event"
          :selected-tab="selectedTab"
          :event-type-name="eventTypeName"
          :request-name="requestName"
          :committee-name="committeeName"
          :associated-request-visible="hasAssociatedRequest"
          :history-loading="historyLoading"
          :history-error="historyError"
          :history-data="historyData"
          :can-upload-gallery="canUpdate"
          :can-delete-gallery="canDelete"
          @update:selected-tab="selectedTab = $event"
        />
      </div>

      <ConfirmDialog
        v-model:visible="deleteVisible"
        title="Confirm Deletion"
        message="Are you sure you want to delete this event? This action cannot be undone."
        confirm-label="Delete"
        cancel-label="Cancel"
        :loading="deleting"
        @confirm="deleteCurrentEvent"
      />
    </PageLayout>
  </div>
</template>
