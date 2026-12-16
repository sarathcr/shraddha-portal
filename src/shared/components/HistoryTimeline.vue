<script setup lang="ts">
import type { HistoryEntry } from '@/shared/types/history.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'
import AppBadge, { type BadgeTone } from '@/shared/components/AppBadge.vue'
import RichTextContent from '@/shared/components/RichTextContent.vue'
import {
  formatHistoryChanges,
  formatHistoryHeadline,
  formatHistoryPerformer,
  formatSourceLabel,
  statusLabel,
} from '@/shared/utils/historyFormatters'

defineProps<{
  entries: HistoryEntry[]
  /** Render each description as sanitized rich text, for entries whose comments come from an editor */
  richDescription?: boolean
}>()

const ACTION_MARKERS: Record<string, { icon: string; tone: string }> = {
  Created: { icon: 'pi pi-plus', tone: 'bg-semantic-success' },
  Updated: { icon: 'pi pi-pencil', tone: 'bg-brand-primary' },
  StatusChanged: { icon: 'pi pi-sync', tone: 'bg-semantic-warning' },
  Deleted: { icon: 'pi pi-trash', tone: 'bg-semantic-error' },
  // Approval workflow actions
  Submitted: { icon: 'pi pi-send', tone: 'bg-semantic-success' },
  Approved: { icon: 'pi pi-check', tone: 'bg-semantic-success' },
  ConcernRaised: { icon: 'pi pi-exclamation-triangle', tone: 'bg-semantic-warning' },
  ConcernResolved: { icon: 'pi pi-replay', tone: 'bg-brand-primary' },
  Cancelled: { icon: 'pi pi-times', tone: 'bg-semantic-error' },
  ApprovalRevoked: { icon: 'pi pi-undo', tone: 'bg-semantic-error' },
  CancellationRequested: { icon: 'pi pi-question-circle', tone: 'bg-semantic-warning' },
  CancellationApproved: { icon: 'pi pi-ban', tone: 'bg-semantic-error' },
  CancellationRejected: { icon: 'pi pi-arrow-circle-right', tone: 'bg-brand-primary' },
}
const DEFAULT_MARKER = {
  icon: 'pi pi-history',
  tone: 'bg-neutral-text-muted',
}

// A record created through CSV import is marked as an import rather than a manual create
const IMPORT_MARKER = { icon: 'pi pi-file-import', tone: 'bg-brand-primary' }

const markerFor = (record: HistoryEntry): { icon: string; tone: string } =>
  record.action === 'Created' && record.source === 'CSV'
    ? IMPORT_MARKER
    : (ACTION_MARKERS[record.action] ?? DEFAULT_MARKER)

const sourceTone = (source: string): BadgeTone => (source === 'CSV' ? 'brand' : 'neutral')

const statusTone = (active: boolean | null): BadgeTone => (active ? 'success' : 'neutral')
</script>

<template>
  <ol class="flex flex-col" data-testid="history-timeline">
    <li
      v-for="(record, index) in entries"
      :key="record.id"
      class="relative flex gap-shr-md pb-shr-lg last:pb-0"
      data-testid="history-event"
    >
      <span
        v-if="index < entries.length - 1"
        class="absolute left-3 top-6 bottom-0 w-px -translate-x-1/2 bg-neutral-divider"
        aria-hidden="true"
      />
      <span
        class="relative flex size-6 shrink-0 items-center justify-center rounded-full text-neutral-surface shadow-shr-subtle ring-4 ring-neutral-surface"
        :class="markerFor(record).tone"
        aria-hidden="true"
        data-testid="history-marker"
      >
        <!-- Decorative icon, not text: sized below the 12px type scale on purpose. `!` is required:
           PrimeVue injects an unlayered `.pi { font-size }` that beats Tailwind utilities. -->
        <i :class="markerFor(record).icon" class="!text-[0.5rem]" />
      </span>

      <div class="flex min-w-0 flex-1 flex-col gap-shr-sm">
        <div class="flex flex-col">
          <p
            class="break-words text-role-label font-semibold text-neutral-text"
            data-testid="history-headline"
          >
            {{ formatHistoryHeadline(record) }}
          </p>
          <time :datetime="record.date" class="text-role-caption text-neutral-text-muted">
            {{ formatDateTimeIST(record.date) }}
          </time>
        </div>
        <div class="flex flex-wrap items-center gap-shr-sm text-role-caption">
          <span class="text-neutral-text-secondary" data-testid="history-performer">{{
            formatHistoryPerformer(record)
          }}</span>
          <span v-if="record.meta" class="text-neutral-text-muted" data-testid="history-meta"
            >&bull; {{ record.meta }}</span
          >
          <AppBadge
            v-if="record.source"
            :value="formatSourceLabel(record.source)"
            :tone="sourceTone(record.source)"
            data-testid="history-source"
          />
        </div>
        <template v-if="!record.changes?.length && record.description">
          <RichTextContent
            v-if="richDescription"
            :content="record.description"
            class="break-words text-role-label text-neutral-text-secondary"
            data-testid="history-description"
          />
          <p
            v-else
            class="break-words text-role-label text-neutral-text-secondary"
            data-testid="history-description"
          >
            {{ record.description }}
          </p>
        </template>

        <div
          v-if="formatHistoryChanges(record).length"
          class="flex flex-col divide-y divide-neutral-divider rounded-shr-12 border border-neutral-divider bg-neutral-background px-shr-md"
        >
          <div
            v-for="(change, changeIndex) in formatHistoryChanges(record)"
            :key="`${record.id}-${changeIndex}`"
            class="flex min-w-0 flex-col gap-shr-xs py-shr-md"
            data-testid="history-change"
            :data-kind="change.kind"
          >
            <p
              class="text-role-caption font-medium text-neutral-text-muted"
              data-testid="history-change-label"
            >
              {{ change.label }}
            </p>

            <p
              v-if="change.kind === 'value'"
              class="break-words text-role-label text-neutral-text"
              data-testid="history-value"
            >
              {{ change.value }}
            </p>

            <p
              v-else-if="change.kind === 'change' && !change.isImage"
              class="flex min-w-0 flex-wrap items-center gap-x-shr-sm gap-y-shr-xs text-role-label"
            >
              <span
                class="min-w-0 break-words text-neutral-text-secondary"
                data-testid="history-before"
              >
                <AppBadge
                  v-if="change.status"
                  :value="statusLabel(change.status.before)"
                  :tone="statusTone(change.status.before)"
                />
                <template v-else>{{ change.before }}</template>
              </span>
              <i
                class="pi pi-arrow-right shrink-0 !text-shr-xs text-brand-primary"
                title="Changed to"
                aria-hidden="true"
                data-testid="history-change-icon"
              />
              <span class="sr-only">changed to</span>
              <span
                class="min-w-0 break-words font-medium text-neutral-text"
                data-testid="history-after"
              >
                <AppBadge
                  v-if="change.status"
                  :value="statusLabel(change.status.after)"
                  :tone="statusTone(change.status.after)"
                />
                <template v-else>{{ change.after }}</template>
              </span>
            </p>

            <p
              v-else-if="change.kind === 'change' && change.isImage"
              class="flex min-w-0 flex-wrap items-center gap-x-shr-sm gap-y-shr-xs text-role-label"
              data-testid="history-image-change"
            >
              <span
                class="min-w-0 break-words text-neutral-text-secondary"
                data-testid="history-before"
              >
                {{ change.before }}
              </span>
              <i
                class="pi pi-arrow-right shrink-0 !text-shr-xs text-brand-primary"
                aria-hidden="true"
              />
              <span
                class="min-w-0 break-words font-medium text-neutral-text"
                data-testid="history-after"
              >
                {{ change.after }}
              </span>
            </p>

            <dl
              v-else-if="change.kind === 'list'"
              class="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-shr-md gap-y-shr-xs"
            >
              <template v-if="change.added.length">
                <dt class="pt-0.5 text-role-caption text-neutral-text-muted">Added</dt>
                <dd class="flex flex-wrap gap-shr-xs" data-testid="history-added">
                  <AppBadge v-for="item in change.added" :key="item" :value="item" tone="success" />
                </dd>
              </template>
              <template v-if="change.removed.length">
                <dt class="pt-0.5 text-role-caption text-neutral-text-muted">Removed</dt>
                <dd class="flex flex-wrap gap-shr-xs" data-testid="history-removed">
                  <AppBadge
                    v-for="item in change.removed"
                    :key="item"
                    :value="item"
                    tone="neutral"
                    class="line-through"
                  />
                </dd>
              </template>
            </dl>

            <div v-if="change.kind === 'permissions'" class="flex flex-col gap-shr-sm">
              <div
                v-for="mod in change.modules"
                :key="mod.module"
                class="flex flex-col gap-shr-xs"
                data-testid="history-permission-module"
              >
                <p class="break-words text-role-label font-medium text-neutral-text">
                  {{ mod.module }}
                </p>
                <div v-if="mod.granted.length" class="flex flex-wrap gap-shr-xs">
                  <AppBadge
                    v-for="perm in mod.granted"
                    :key="perm"
                    :value="perm"
                    tone="brand"
                    class="capitalize"
                  />
                </div>
                <dl
                  v-else
                  class="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-shr-md gap-y-shr-xs"
                >
                  <template v-if="mod.added.length">
                    <dt class="pt-0.5 text-role-caption text-neutral-text-muted">Added</dt>
                    <dd class="flex flex-wrap gap-shr-xs" data-testid="history-added">
                      <AppBadge
                        v-for="perm in mod.added"
                        :key="perm"
                        :value="perm"
                        tone="success"
                      />
                    </dd>
                  </template>
                  <template v-if="mod.removed.length">
                    <dt class="pt-0.5 text-role-caption text-neutral-text-muted">Removed</dt>
                    <dd class="flex flex-wrap gap-shr-xs" data-testid="history-removed">
                      <AppBadge
                        v-for="perm in mod.removed"
                        :key="perm"
                        :value="perm"
                        tone="neutral"
                        class="capitalize line-through"
                      />
                    </dd>
                  </template>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  </ol>
</template>
