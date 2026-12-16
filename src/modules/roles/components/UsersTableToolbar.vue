<script setup lang="ts">
import { AppButton, TableSearch } from '@/shared/components'

defineProps<{
  selectedCount: number
  canCreate: boolean
  canDelete: boolean
  isBulkDeleting?: boolean
}>()

const search = defineModel<string>({ required: true })

const emit = defineEmits<{
  (e: 'search', query: string): void
  (e: 'bulk-delete'): void
  (e: 'import'): void
  (e: 'new-user'): void
}>()
</script>

<template>
  <div class="flex w-full min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
    <TableSearch
      v-model="search"
      input-id="user-directory-search"
      placeholder="Search users"
      @search="(query?: string) => emit('search', query ?? search)"
    />
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
      <span v-if="selectedCount" class="text-role-caption text-neutral-text-secondary">
        {{ selectedCount }} selected
      </span>
      <AppButton
        v-if="canDelete && selectedCount"
        label="Delete selected"
        icon="pi pi-trash"
        variant="danger"
        @click="emit('bulk-delete')"
        :disabled="isBulkDeleting"
        :loading="isBulkDeleting"
      />
      <AppButton
        v-if="canCreate"
        label="Import users"
        icon="pi pi-upload"
        variant="secondary"
        @click="emit('import')"
      />
      <AppButton v-if="canCreate" label="Create User" icon="pi pi-plus" @click="emit('new-user')" />
    </div>
  </div>
</template>
