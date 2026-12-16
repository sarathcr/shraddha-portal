<script setup lang="ts">
import { computed, Comment, Fragment, type VNode } from 'vue'
import AppCardSkeleton from './skeletons/AppCardSkeleton.vue'

/**
 * Responsive grid for `AppCard`s: 1 column, 2 from `sm` (640px), 3 from `lg` (1024px),
 * and optionally 4 from `2xl` (1536px). Cards in a row share the same height.
 */
const props = withDefaults(
  defineProps<{
    maxColumns?: 2 | 3 | 4
    loading?: boolean
    skeletonCount?: number
    /** Forwarded to each skeleton */
    skeletonHasAvatar?: boolean
    skeletonMetaCount?: number
    skeletonHasFooter?: boolean
  }>(),
  {
    maxColumns: 3,
    loading: false,
    skeletonCount: 3,
    skeletonHasAvatar: true,
    skeletonMetaCount: 2,
    skeletonHasFooter: false,
  },
)

const slots = defineSlots<{ default?: () => VNode[] }>()

const COLUMNS: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4',
}

const columnClass = computed(() => COLUMNS[props.maxColumns])

// Flattens `v-for` fragments so each card gets its own list item
const flatten = (nodes: VNode[]): VNode[] =>
  nodes.flatMap((node) => {
    if (node.type === Comment) return []
    if (node.type === Fragment && Array.isArray(node.children)) {
      return flatten(node.children as VNode[])
    }
    return [node]
  })

const items = computed(() => flatten(slots.default?.() ?? []))
</script>

<template>
  <div
    role="list"
    class="grid auto-rows-fr gap-shr-md"
    :class="columnClass"
    :aria-busy="loading || undefined"
    data-testid="app-card-grid"
  >
    <template v-if="loading">
      <div v-for="n in skeletonCount" :key="`skeleton-${n}`" role="listitem" class="min-w-0">
        <AppCardSkeleton
          :has-avatar="skeletonHasAvatar"
          :meta-count="skeletonMetaCount"
          :has-footer="skeletonHasFooter"
        />
      </div>
    </template>
    <template v-else>
      <div v-for="(item, index) in items" :key="item.key ?? index" role="listitem" class="min-w-0">
        <component :is="item" />
      </div>
    </template>
  </div>
</template>
