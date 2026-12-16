<script setup lang="ts">
import { computed } from 'vue'
import ActionMenu from './ActionMenu.vue'
import type { MenuItem } from './AppMenu.vue'

/** Standard View / Edit / History / Delete menu, so every record lists its actions the same way. */
const props = withDefaults(
  defineProps<{
    /** Accessible name for the trigger, e.g. "Actions for Nisha Rao" */
    title: string
    canView?: boolean
    canUpdate?: boolean
    canViewHistory?: boolean
    canDelete?: boolean
    /** When set, Edit is shown but disabled, with this reason on hover */
    editDisabledReason?: string
    /** When set, Delete is shown but disabled, with this reason on hover */
    deleteDisabledReason?: string
    /** Record-specific items listed before the standard ones, e.g. "Add Sub-module" */
    extraItems?: MenuItem[]
  }>(),
  { extraItems: () => [] },
)

const emit = defineEmits<{
  (e: 'view'): void
  (e: 'edit'): void
  (e: 'history'): void
  (e: 'delete'): void
}>()

const items = computed((): MenuItem[] => {
  const menuItems: MenuItem[] = [...props.extraItems]
  if (props.canView)
    menuItems.push({ label: 'View', icon: 'pi pi-eye', command: () => emit('view') })
  if (props.canUpdate)
    menuItems.push({
      label: 'Edit',
      icon: 'pi pi-pencil',
      disabled: !!props.editDisabledReason,
      title: props.editDisabledReason,
      command: () => emit('edit'),
    })
  if (props.canViewHistory)
    menuItems.push({ label: 'History', icon: 'pi pi-history', command: () => emit('history') })
  if (props.canDelete)
    menuItems.push({
      label: 'Delete',
      icon: 'pi pi-trash',
      disabled: !!props.deleteDisabledReason,
      title: props.deleteDisabledReason,
      command: () => emit('delete'),
    })
  return menuItems
})
</script>

<template>
  <ActionMenu :items="items" :title="title" />
</template>
