<script setup lang="ts">
import { computed, ref } from 'vue'
import AppBadge, { type BadgeTone } from './AppBadge.vue'
import AppPopover from './AppPopover.vue'

export interface BadgeOverflowItem {
  key: string
  label: string
  tone?: BadgeTone
}

/**
 * The first item as a badge, plus a neutral `+N` chip: hovering lists every item in a tooltip,
 * clicking opens a popover with them as badges (the Roles listing pattern).
 */
const props = withDefaults(
  defineProps<{
    items: BadgeOverflowItem[]
    /** Popover id, unique on the page */
    popoverId: string
    /** Plural noun for the chip's accessible name: `Show all 3 <noun>: …` */
    noun: string
    /** Accessible name of the popover list */
    listLabel: string
    chipTestId?: string
  }>(),
  { chipTestId: 'badge-overflow-more' },
)

const first = computed(() => props.items[0])
const extraCount = computed(() => props.items.length - 1)
const labels = computed(() => props.items.map((item) => item.label))
// One item per line in the hover tooltip
const tooltip = computed(() => ({
  value: labels.value.join('\n'),
  pt: { text: { class: 'whitespace-pre-line text-role-caption' } },
}))
const popoverRef = ref<InstanceType<typeof AppPopover> | null>(null)
const togglePopover = (event: Event): void => {
  popoverRef.value?.toggle(event)
}
</script>

<template>
  <div v-if="first" class="flex items-center gap-1.5">
    <AppBadge :value="first.label" :tone="first.tone ?? 'brand'" size="sm" />
    <button
      v-if="extraCount > 0"
      v-tooltip.bottom="tooltip"
      type="button"
      class="shrink-0 cursor-pointer rounded-shr-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      :aria-label="`Show all ${items.length} ${noun}: ${labels.join(', ')}`"
      aria-haspopup="dialog"
      :aria-controls="popoverId"
      :data-testid="chipTestId"
      @click.stop="togglePopover"
    >
      <AppBadge tone="neutral" size="sm" class="hover:bg-neutral-divider">
        +{{ extraCount }}
      </AppBadge>
    </button>
    <AppPopover v-if="extraCount > 0" :id="popoverId" ref="popoverRef">
      <ul class="flex max-w-72 flex-wrap gap-1 font-poppins" :aria-label="listLabel">
        <li v-for="item in items" :key="item.key">
          <AppBadge :value="item.label" :tone="item.tone ?? 'brand'" size="sm" />
        </li>
      </ul>
    </AppPopover>
  </div>
</template>
