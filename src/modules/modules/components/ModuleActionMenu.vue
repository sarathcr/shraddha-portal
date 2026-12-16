<script setup lang="ts">
import { computed } from 'vue'
import { RecordActionMenu, type MenuItem } from '@/shared/components'

/** ⋮ menu for a module: Add Sub-module, Edit, History, Delete, each shown only when allowed. */
const props = defineProps<{
  moduleName: string
  isActive: boolean
  hasInactiveAncestor: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}>()

const emit = defineEmits<{
  (e: 'add-submodule'): void
  (e: 'edit'): void
  (e: 'history'): void
  (e: 'delete'): void
}>()

const extraItems = computed((): MenuItem[] =>
  props.canCreate && props.isActive && !props.hasInactiveAncestor
    ? [{ label: 'Add Sub-module', icon: 'pi pi-plus', command: () => emit('add-submodule') }]
    : [],
)
</script>

<template>
  <RecordActionMenu
    :title="`Actions for ${moduleName}`"
    :extra-items="extraItems"
    :can-update="canUpdate"
    :can-view-history="true"
    :can-delete="canDelete"
    @edit="emit('edit')"
    @history="emit('history')"
    @delete="emit('delete')"
  />
</template>
