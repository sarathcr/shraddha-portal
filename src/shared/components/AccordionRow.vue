<script setup lang="ts">
import AppBadge, { type BadgeTone } from './AppBadge.vue'

/** Expandable list row: a clickable header with status and actions, and a details panel. */
defineProps<{
  expanded: boolean
  /** Id of the details panel, linked from the header button for screen readers */
  panelId: string
  /** Accessible name for the header button, e.g. "Show permissions for Admin" */
  toggleLabel: string
  /** Accessible name for the details panel */
  panelLabel: string
  /** Shown as an Active / Inactive badge before the actions, unless `status` is set */
  isActive?: boolean
  /** Replaces the Active / Inactive badge, e.g. a collection status */
  status?: { label: string; tone: BadgeTone }
  panelClass?: string
  /** Keeps the panel mounted while collapsed, so its state (e.g. unsaved input) survives */
  keepMounted?: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle'): void
}>()
</script>

<template>
  <article
    class="cursor-pointer bg-neutral-background px-shr-md py-shr-md transition-colors hover:bg-white sm:px-shr-lg"
    @click="emit('toggle')"
  >
    <div class="flex flex-wrap items-center justify-between gap-shr-md">
      <button
        type="button"
        class="flex min-w-0 flex-1 cursor-pointer flex-col items-start px-shr-sm py-shr-xs text-left font-poppins focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        :aria-expanded="expanded"
        :aria-controls="panelId"
        :aria-label="toggleLabel"
        @click.stop="emit('toggle')"
      >
        <!-- A custom header replaces the chevron, title and badge, e.g. a summary with stats -->
        <slot name="header" :expanded="expanded">
          <span class="flex max-w-full flex-wrap items-center gap-x-shr-md gap-y-shr-xs text-left">
            <i
              class="pi"
              :class="expanded ? 'pi-chevron-down' : 'pi-chevron-right'"
              aria-hidden="true"
            ></i>
            <slot name="title" />
          </span>
        </slot>
      </button>
      <div
        v-if="!$slots.header || $slots.actions"
        class="flex flex-wrap items-center justify-end gap-shr-sm"
        @click.stop
      >
        <AppBadge
          v-if="!$slots.header"
          :value="status ? status.label : isActive ? 'Active' : 'Inactive'"
          :tone="status ? status.tone : isActive ? 'success' : 'neutral'"
        />
        <slot name="actions" />
      </div>
    </div>

    <div
      v-if="expanded || keepMounted"
      v-show="expanded"
      :id="panelId"
      class="mt-shr-md rounded-lg border border-neutral-divider bg-white p-shr-md hover:bg-white"
      :class="panelClass"
      :aria-label="panelLabel"
      @click.stop
    >
      <slot />
    </div>
  </article>
</template>
