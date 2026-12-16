<script setup lang="ts">
import {
  AppAlert,
  AppTabList,
  AppTabPanel,
  AppTabPanels,
  AppTabs,
  DetailViewSkeleton,
  HistoryTimeline,
  NoData,
} from '@/shared/components'
import type { Event } from '@/modules/events/types/event.types'
import type { HistoryEntry } from '@/shared/types/history.types'
import EventGalleryPanel from './EventGalleryPanel.vue'
import EventDetailOverview from './EventDetailOverview.vue'

const props = defineProps<{
  event: Event
  selectedTab: string
  eventTypeName: string
  committeeName: string
  requestName: string
  associatedRequestVisible: boolean
  historyLoading: boolean
  historyError: string | null
  historyData: HistoryEntry[]
  canUploadGallery: boolean
  canDeleteGallery: boolean
}>()
const emit = defineEmits<{ 'update:selectedTab': [value: string] }>()
const tabs = [
  {
    value: 'overview',
    title: 'Overview',
    icon: 'pi pi-info-circle',
    testId: 'event-detail-tab-overview',
  },
  { value: 'gallery', title: 'Gallery', icon: 'pi pi-images', testId: 'event-detail-tab-gallery' },
  { value: 'history', title: 'History', icon: 'pi pi-history', testId: 'event-detail-tab-history' },
]
</script>

<template>
  <div
    class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
  >
    <AppTabs
      :value="props.selectedTab"
      scrollable
      @update:value="emit('update:selectedTab', String($event))"
    >
      <AppTabList :tabs="tabs" :selected-value="props.selectedTab" />
      <AppTabPanels class="min-w-0 p-0!">
        <AppTabPanel value="overview">
          <EventDetailOverview
            :event="props.event"
            :event-type-name="props.eventTypeName"
            :committee-name="props.committeeName"
            :request-name="props.requestName"
            :associated-request-visible="props.associatedRequestVisible"
          />
        </AppTabPanel>
        <AppTabPanel value="gallery">
          <div v-if="props.selectedTab === 'gallery'" class="p-4 sm:p-6">
            <EventGalleryPanel
              :event-id="String(props.event.id ?? '')"
              :can-upload="props.canUploadGallery"
              :can-delete="props.canDeleteGallery"
            />
          </div>
        </AppTabPanel>
        <AppTabPanel value="history">
          <div class="p-4 sm:p-6">
            <DetailViewSkeleton v-if="props.historyLoading" data-testid="event-history-loading" />
            <AppAlert
              v-else-if="props.historyError"
              tone="error"
              title="History unavailable"
              :message="props.historyError"
              data-testid="event-history-error"
            />
            <HistoryTimeline
              v-else-if="props.historyData.length"
              :entries="props.historyData"
              data-testid="event-history"
            />
            <NoData
              v-else
              bordered
              icon="pi pi-history"
              title="No history yet"
              data-testid="event-history-empty"
            />
          </div>
        </AppTabPanel>
      </AppTabPanels>
    </AppTabs>
  </div>
</template>
