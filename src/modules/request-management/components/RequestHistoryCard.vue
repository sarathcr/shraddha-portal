<script setup lang="ts">
import { computed } from 'vue'
import { HistoryTimeline, SectionCard } from '@/shared/components'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { toHistoryEntries } from '@/modules/request-management/utils/requestMapper'

/** The request's history, inline on both detail screens, in the shared history timeline format. */
const props = defineProps<{
  request: Pick<RequestDto, 'history' | 'creatorEmail' | 'stages'>
}>()

const entries = computed(() => toHistoryEntries(props.request))
</script>

<template>
  <SectionCard title="History" data-testid="request-history-card">
    <template #actions>
      <span class="font-poppins text-role-caption text-neutral-text-muted">
        {{ entries.length }} {{ entries.length === 1 ? 'event' : 'events' }}
      </span>
    </template>
    <HistoryTimeline v-if="entries.length" :entries="entries" rich-description />
    <p v-else class="font-poppins text-role-label text-neutral-text-muted">No records found</p>
  </SectionCard>
</template>
