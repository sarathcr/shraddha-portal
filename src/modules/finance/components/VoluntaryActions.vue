<script setup lang="ts">
import RecordActionMenu from '@/shared/components/RecordActionMenu.vue'

/** One action menu for voluntary contribution rows and cards: View, Edit, Delete and History */
defineProps<{ name: string; canEdit: boolean; canDelete: boolean }>()

const emit = defineEmits<{
  (e: 'view'): void
  (e: 'edit'): void
  (e: 'delete'): void
  (e: 'history'): void
}>()
</script>

<template>
  <RecordActionMenu
    :title="`Actions for ${name}`"
    can-view
    :can-update="canEdit"
    :can-delete="canDelete"
    can-view-history
    @view="emit('view')"
    @edit="emit('edit')"
    @delete="emit('delete')"
    @history="emit('history')"
  />
</template>
