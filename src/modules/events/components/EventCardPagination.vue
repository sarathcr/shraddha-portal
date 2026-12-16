<script setup lang="ts">
import { computed } from 'vue'
import { AppButton } from '@/shared/components'

const props = defineProps<{
  pageNumber: number
  pageSize: number
  totalRecords: number
  loading?: boolean
}>()

const emit = defineEmits<{ (event: 'change', pageNumber: number): void }>()

const totalPages = computed(() =>
  props.totalRecords > 0 ? Math.ceil(props.totalRecords / props.pageSize) : 1,
)
</script>

<template>
  <div
    v-if="totalRecords > pageSize"
    class="flex items-center justify-between border-t border-neutral-divider px-4 py-3 sm:px-6"
    data-testid="event-card-pagination"
  >
    <span class="font-poppins text-role-caption text-neutral-text-muted">
      Page {{ pageNumber }} of {{ totalPages }}
    </span>
    <div class="flex items-center gap-2">
      <AppButton
        data-testid="event-card-prev-page"
        label="Previous"
        icon="pi pi-chevron-left"
        variant="secondary"
        size="small"
        :disabled="pageNumber <= 1 || loading"
        @click="emit('change', pageNumber - 1)"
      />
      <AppButton
        data-testid="event-card-next-page"
        label="Next"
        icon="pi pi-chevron-right"
        variant="secondary"
        size="small"
        :disabled="pageNumber >= totalPages || loading"
        @click="emit('change', pageNumber + 1)"
      />
    </div>
  </div>
</template>
