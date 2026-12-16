<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppDrawer from './AppDrawer.vue'
import type { HistoryRecord, HistoryEntry, HistorySubject } from '@/shared/types/history.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'
import { initials } from '@/shared/utils/nameUtils'
import AppBadge from '@/shared/components/AppBadge.vue'
import HistoryTimeline from './HistoryTimeline.vue'
import NoData from '@/shared/components/NoData.vue'
import { displayRoles } from '@/shared/utils/roleBadge'
import HistoryDrawerSkeleton from '@/shared/components/skeletons/HistoryDrawerSkeleton.vue'
import { statusLabel } from '@/shared/utils/historyFormatters'

const props = withDefaults(
  defineProps<{
    visible: boolean
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    historyData: (HistoryRecord | HistoryEntry | any)[]
    loading?: boolean
    error?: string | null
    title?: string
    subject?: HistorySubject | null
  }>(),
  { title: 'Audit History' },
)

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
}>()

const drawerVisible = ref(props.visible)

watch(
  () => props.visible,
  (val) => {
    drawerVisible.value = val
  },
)

watch(drawerVisible, (val) => {
  emit('update:visible', val)
})

// Audit API entries carry `changes` and render as a timeline; placeholder entries keep their cards
const auditEntries = computed((): HistoryEntry[] =>
  (props.historyData ?? []).filter((r) => Array.isArray(r?.changes)),
)
const placeholderEntries = computed(() =>
  (props.historyData ?? []).filter((r) => !Array.isArray(r?.changes)),
)

const SUBJECT_LABELS = {
  user: 'User',
  role: 'Role',
  committee: 'Committee',
  requestType: 'Request type',
  module: 'Module',
  eventType: 'Event Type',
  event: 'Event',
  voluntaryContribution: 'Voluntary contribution',
  fundGroup: 'Fund group',
} as const
const subjectLabel = computed((): string => SUBJECT_LABELS[props.subject?.kind ?? 'user'])
</script>

<template>
  <AppDrawer
    v-model:visible="drawerVisible"
    position="right"
    :header="title"
    :blockScroll="true"
    class="!w-[400px] !max-w-[90vw] font-poppins"
  >
    <template #header>
      <div class="p-drawer-title">{{ title }}</div>
    </template>

    <div class="flex flex-col gap-shr-lg font-poppins">
      <section
        v-if="subject"
        class="flex items-start gap-shr-md rounded-shr-12 bg-brand-primary p-shr-md text-neutral-surface shadow-shr-raised"
        data-testid="history-subject"
        :aria-label="`${subjectLabel} details`"
      >
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-surface text-role-label font-semibold text-brand-primary"
          aria-hidden="true"
        >
          <i v-if="subject.kind === 'role'" class="pi pi-shield" />
          <i v-else-if="subject.kind === 'committee'" class="pi pi-users" />
          <i v-else-if="subject.kind === 'voluntaryContribution'" class="pi pi-wallet" />
          <i v-else-if="subject.kind === 'fundGroup'" class="pi pi-users" />
          <template v-else>{{ initials(subject.name) }}</template>
        </span>
        <div class="flex min-w-0 flex-1 flex-col gap-shr-xs">
          <div class="flex items-start justify-between gap-shr-sm">
            <p
              class="min-w-0 break-words text-role-card-title font-semibold text-neutral-surface"
              data-testid="history-subject-name"
            >
              {{ subject.name }}
            </p>
            <AppBadge
              v-if="subject.status !== undefined"
              tone="inverse"
              class="shrink-0 gap-1.5"
              data-testid="history-subject-status"
              :data-status="subject.status ? 'active' : 'inactive'"
            >
              <span
                class="size-1.5 rounded-full"
                :class="subject.status ? 'bg-green-400' : 'bg-neutral-border'"
                aria-hidden="true"
              />
              {{ statusLabel(subject.status) }}
            </AppBadge>
          </div>
          <p
            v-if="subject.meta?.length"
            class="break-words text-role-caption text-brand-primary-light"
            data-testid="history-subject-meta"
          >
            {{ subject.meta.join(' · ') }}
          </p>
          <div
            v-if="subject.roles"
            class="flex flex-wrap gap-shr-xs"
            data-testid="history-subject-roles"
            aria-label="Roles"
          >
            <template v-if="subject.roles.length">
              <AppBadge
                v-for="role in displayRoles(subject.roles, (name) => name)"
                :key="role"
                :value="role"
                tone="inverse"
                size="sm"
              />
            </template>
            <AppBadge v-else value="No role assigned" tone="inverse" size="sm" class="italic" />
          </div>
          <p
            v-if="subject.description"
            class="break-words text-role-label text-brand-primary-light"
            data-testid="history-subject-description"
          >
            {{ subject.description }}
          </p>
        </div>
      </section>

      <HistoryDrawerSkeleton v-if="loading" />
      <div
        v-else-if="error"
        role="alert"
        class="p-4 text-center text-shr-xs text-semantic-error font-poppins"
      >
        {{ error }}
      </div>
      <template v-else-if="historyData && historyData.length">
        <HistoryTimeline v-if="auditEntries.length" :entries="auditEntries" />

        <div v-if="placeholderEntries.length" class="flex flex-col gap-4 p-2">
          <div
            v-for="record in placeholderEntries"
            :key="record.id"
            class="p-3 rounded-xl bg-neutral-background border border-neutral-divider flex flex-col gap-1 text-shr-xs font-poppins"
          >
            <div class="flex items-center justify-between font-semibold text-neutral-text">
              <span class="capitalize">{{ record.action }}</span>
              <span class="text-shr-xs text-neutral-text-muted">{{
                formatDateTimeIST(record.performedAt || record.date)
              }}</span>
            </div>
            <span class="text-neutral-text-secondary"
              >By: {{ record.performedBy || record.user }}</span
            >
            <div v-if="record.field" class="text-neutral-text-secondary mt-1">
              Field: <strong>{{ record.field }}</strong>
              <span v-if="record.newValue"> &rarr; {{ record.newValue }}</span>
            </div>
          </div>
        </div>
      </template>
      <NoData
        v-else
        bordered
        icon="pi pi-history"
        title="No history yet"
        data-testid="history-empty"
      />
    </div>
  </AppDrawer>
</template>
