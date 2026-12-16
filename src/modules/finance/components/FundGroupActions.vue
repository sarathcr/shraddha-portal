<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import RecordActionMenu from '@/shared/components/RecordActionMenu.vue'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'

/** One action menu for fund group rows and cards: View, Edit, History and Delete */
defineProps<{ name: string }>()

const emit = defineEmits<{
  (e: 'view'): void
  (e: 'edit'): void
  (e: 'delete'): void
  (e: 'history'): void
}>()

const { canUpdate, canDelete } = useModulePermissions(MODULE_IDS.FundGroups)
</script>

<template>
  <RecordActionMenu
    :title="`Actions for ${name}`"
    can-view
    :can-update="canUpdate"
    :can-delete="canDelete"
    can-view-history
    @view="emit('view')"
    @edit="emit('edit')"
    @delete="emit('delete')"
    @history="emit('history')"
  />
</template>
