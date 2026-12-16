<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, AppToggleSwitch } from '@/shared/components'
import type { FlattenedModuleNode } from '../composables/useModules'
import { useDisplayedStatus } from '../composables/useDisplayedStatus'
import { visibleGuideColumns } from '../utils/moduleTreeHelpers'
import ModuleActionMenu from './ModuleActionMenu.vue'

/**
 * One sub-module inside a root module's panel, drawn as a tree row: guide columns and a
 * ├ / └ connector on the left, the name line, and a fixed control column on the right.
 * `item.depth` is relative to the root (1 = first level).
 */
const props = defineProps<{
  item: FlattenedModuleNode
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  /** Draw the light divider above this row's content; false for the first row in a panel */
  showDivider?: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-status', value: boolean): void
  (e: 'add-submodule'): void
  (e: 'edit'): void
  (e: 'history'): void
  (e: 'delete'): void
}>()

const isActive = computed(() => props.item.node.isActive !== false)
const isParent = computed(() => props.item.descendantCount > 0)
const isMuted = computed(() => !isActive.value || props.item.hasInactiveAncestor)
const guides = computed(() => visibleGuideColumns(props.item.ancestorHasNextSibling))

const { displayedStatus, onStatusChange } = useDisplayedStatus(
  () => isActive.value,
  (value) => emit('toggle-status', value),
)
</script>

<template>
  <li
    :data-testid="`sub-module-row-${item.node.id}`"
    :data-depth="item.depth"
    class="flex px-shr-sm transition-colors hover:bg-neutral-background focus-within:bg-neutral-background"
  >
    <!-- Tree connectors: one guide column per visible ancestor level, then this row's elbow.
         The connector meets the centre of the 2.75rem name line (1.375rem from the top). -->
    <span
      v-for="(continues, index) in guides"
      :key="index"
      data-testid="tree-guide"
      :data-continues="continues"
      class="relative w-shr-xl shrink-0"
      aria-hidden="true"
    >
      <span v-if="continues" class="absolute inset-y-0 left-1/2 border-l border-neutral-divider" />
    </span>
    <span
      data-testid="tree-elbow"
      :data-last="item.isLastChild"
      class="relative w-shr-xl shrink-0"
      aria-hidden="true"
    >
      <span
        class="absolute top-0 left-1/2 border-l border-neutral-divider"
        :class="item.isLastChild ? 'h-[1.375rem]' : 'bottom-0'"
      />
      <span class="absolute top-[1.375rem] left-1/2 w-1/2 border-t border-neutral-divider" />
    </span>

    <!-- The divider sits on the content only, so it never crosses the connector columns. -->
    <div
      data-testid="sub-module-content"
      class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-shr-md"
      :class="{ 'border-t border-neutral-divider': showDivider }"
    >
      <div class="flex min-h-11 min-w-0 flex-1 items-center gap-shr-sm py-shr-xs">
        <i
          v-if="isParent"
          data-testid="tree-marker-parent"
          class="pi pi-folder shrink-0 !text-shr-sm text-neutral-text-muted"
          aria-hidden="true"
        />
        <span
          v-else
          data-testid="tree-marker-leaf"
          class="size-1.5 shrink-0 rounded-full bg-neutral-border"
          aria-hidden="true"
        />
        <span
          data-testid="sub-module-name"
          class="min-w-0 break-words font-poppins text-role-label"
          :class="[
            isParent ? 'font-medium' : 'font-normal',
            isMuted ? 'text-neutral-text-muted' : 'text-neutral-text',
          ]"
        >
          {{ item.node.module }}
        </span>
        <span
          v-if="isParent"
          class="shrink-0 rounded-shr-pill border border-neutral-divider bg-neutral-surface px-shr-sm font-poppins text-role-caption text-neutral-text-secondary"
        >
          {{ item.descendantCount }} sub-module{{ item.descendantCount > 1 ? 's' : '' }}
        </span>
      </div>

      <!-- Fixed-width slots keep badge, switch and menu aligned across every depth. -->
      <div class="flex shrink-0 items-center gap-shr-sm pb-shr-xs sm:pb-0">
        <span class="flex w-[4.5rem] justify-end">
          <AppBadge
            :value="isActive ? 'Active' : 'Inactive'"
            :tone="isActive ? 'success' : 'neutral'"
            size="sm"
          />
        </span>
        <span data-testid="switch-slot" class="flex w-10 justify-center">
          <AppToggleSwitch
            v-if="canUpdate"
            :modelValue="displayedStatus"
            :disabled="item.hasInactiveAncestor && !isActive"
            :aria-label="`Set ${item.node.module} ${isActive ? 'inactive' : 'active'}`"
            @update:modelValue="onStatusChange"
          />
        </span>
        <span class="flex w-8 justify-center">
          <ModuleActionMenu
            :module-name="item.node.module"
            :is-active="isActive"
            :has-inactive-ancestor="item.hasInactiveAncestor"
            :can-create="canCreate"
            :can-update="canUpdate"
            :can-delete="canDelete"
            @add-submodule="emit('add-submodule')"
            @edit="emit('edit')"
            @history="emit('history')"
            @delete="emit('delete')"
          />
        </span>
      </div>
    </div>
  </li>
</template>
