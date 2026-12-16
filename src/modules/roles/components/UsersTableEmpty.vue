<script setup lang="ts">
import { NoData } from '@/shared/components'

defineProps<{
  loadError?: string | null
  searching: boolean
}>()
</script>

<template>
  <div v-if="loadError" class="p-6 text-center text-role-body text-semantic-error" role="alert">
    {{ loadError }}
  </div>
  <NoData v-else-if="searching" variant="no-results" title="No users match your search" />
  <NoData v-else icon="pi pi-users" title="No users yet" />
</template>
