<script setup lang="ts">
import { ref, watch } from 'vue'
import { TableSearch } from '@/shared/components'

/**
 * The shared `TableSearch` (300 ms debounce, Enter to apply) bound to a listing's `search` query
 * value: the box follows outside changes such as Clear search, and applied terms are emitted.
 */
const props = defineProps<{ search: string; inputId: string; placeholder: string }>()

const emit = defineEmits<{ (e: 'update:search', value: string): void }>()

const text = ref(props.search)
watch(
  () => props.search,
  (value) => {
    if (value !== text.value.trim()) text.value = value
  },
)
</script>

<template>
  <TableSearch
    v-model="text"
    :inputId="inputId"
    :placeholder="placeholder"
    @search="(value) => emit('update:search', value)"
  />
</template>
