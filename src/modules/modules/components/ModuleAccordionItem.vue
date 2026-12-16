<script setup lang="ts">
import { computed } from 'vue'
import { AccordionRow, AppButton, AppToggleSwitch } from '@/shared/components'
import type { ModuleTreeNode } from '@/core/permissions/types/module.types'
import { countDescendants, flattenModuleTree } from '../composables/useModules'
import { useDisplayedStatus } from '../composables/useDisplayedStatus'
import ModuleActionMenu from './ModuleActionMenu.vue'
import SubModuleRow from './SubModuleRow.vue'

/** A root module as an accordion: header with status and ⋮ menu, panel listing its sub-modules. */
const props = defineProps<{
  node: ModuleTreeNode
  isExpanded: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-expand'): void
  (e: 'toggle-status', node: ModuleTreeNode, value: boolean): void
  (e: 'add-submodule', node: ModuleTreeNode): void
  (e: 'edit', node: ModuleTreeNode): void
  (e: 'history', node: ModuleTreeNode): void
  (e: 'delete', node: ModuleTreeNode): void
}>()

const isActive = computed(() => props.node.isActive !== false)
const subModuleCount = computed(() => countDescendants(props.node))
const rows = computed(() => flattenModuleTree(props.node.subModules ?? [], 1, !isActive.value))
const panelId = computed(() => `module-sub-modules-${props.node.id}`)

const { displayedStatus, onStatusChange } = useDisplayedStatus(
  () => isActive.value,
  (value) => emit('toggle-status', props.node, value),
)
</script>

<template>
  <AccordionRow
    :data-testid="`module-accordion-${node.id}`"
    :expanded="isExpanded"
    :panel-id="panelId"
    :toggle-label="`${isExpanded ? 'Hide' : 'Show'} sub-modules for ${node.module}`"
    :panel-label="`${node.module} sub-modules`"
    :is-active="isActive"
    @toggle="emit('toggle-expand')"
  >
    <template #title>
      <span
        class="break-words font-poppins text-role-card-title font-semibold text-neutral-text hover:text-brand-primary"
      >
        {{ node.module }}
      </span>
      <span
        v-if="subModuleCount > 0"
        class="rounded-shr-pill bg-neutral-background px-shr-sm py-shr-xs font-poppins text-role-caption text-neutral-text-secondary"
      >
        {{ subModuleCount }} sub-module{{ subModuleCount > 1 ? 's' : '' }}
      </span>
    </template>

    <template #actions>
      <AppToggleSwitch
        v-if="canUpdate"
        :modelValue="displayedStatus"
        :aria-label="`Set ${node.module} ${isActive ? 'inactive' : 'active'}`"
        @update:modelValue="onStatusChange"
      />
      <ModuleActionMenu
        :module-name="node.module"
        :is-active="isActive"
        :has-inactive-ancestor="false"
        :can-create="canCreate"
        :can-update="canUpdate"
        :can-delete="canDelete"
        @add-submodule="emit('add-submodule', node)"
        @edit="emit('edit', node)"
        @history="emit('history', node)"
        @delete="emit('delete', node)"
      />
    </template>

    <ul v-if="rows.length" class="flex flex-col" :aria-label="`${node.module} sub-modules`">
      <SubModuleRow
        v-for="(item, index) in rows"
        :key="item.node.id"
        :item="item"
        :show-divider="index > 0"
        :can-create="canCreate"
        :can-update="canUpdate"
        :can-delete="canDelete"
        @toggle-status="emit('toggle-status', item.node, $event)"
        @add-submodule="emit('add-submodule', item.node)"
        @edit="emit('edit', item.node)"
        @history="emit('history', item.node)"
        @delete="emit('delete', item.node)"
      />
    </ul>
    <div
      v-else
      data-testid="module-empty-panel"
      class="flex flex-wrap items-center justify-between gap-shr-sm rounded-lg border border-dashed border-neutral-border bg-white px-shr-md py-shr-lg"
    >
      <p class="font-poppins text-role-caption text-neutral-text-muted">
        No sub-modules have been added to {{ node.module }} yet.
      </p>
      <AppButton
        v-if="canCreate && isActive"
        label="Add Sub-module"
        icon="pi pi-plus"
        size="small"
        variant="secondary"
        :aria-label="`Add sub-module to ${node.module}`"
        @click="emit('add-submodule', node)"
      />
    </div>
  </AccordionRow>
</template>
