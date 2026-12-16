<script setup lang="ts">
import DataTable from 'primevue/datatable'
import type {
  DataTablePageEvent,
  DataTableSortEvent,
  DataTableFilterEvent,
  DataTableFilterMeta,
  DataTableRowClickEvent,
} from '@/shared/types/baseTable.types'

defineOptions({ inheritAttrs: false })

defineProps<{
  value?: unknown[]
  loading?: boolean
  paginator?: boolean
  rows?: number
  totalRecords?: number
  lazy?: boolean
  filterDisplay?: 'menu' | 'row'
  filters?: DataTableFilterMeta
  selectionMode?: 'single' | 'multiple'
  selection?: unknown
  scrollable?: boolean
  scrollHeight?: string
}>()

const emit = defineEmits<{
  (e: 'update:selection', value: unknown): void
  (e: 'page', event: DataTablePageEvent): void
  (e: 'sort', event: DataTableSortEvent): void
  (e: 'filter', event: DataTableFilterEvent): void
  (e: 'rowClick', event: DataTableRowClickEvent): void
  (e: 'row-click', event: DataTableRowClickEvent): void
}>()
</script>

<template>
  <DataTable
    v-bind="$attrs"
    :value="value"
    :loading="loading"
    :paginator="paginator"
    :rows="rows"
    :totalRecords="totalRecords"
    :lazy="lazy"
    :filterDisplay="filterDisplay"
    :filters="filters"
    :selectionMode="selectionMode"
    :selection="selection"
    :scrollable="scrollable"
    :scrollHeight="scrollHeight"
    @update:selection="emit('update:selection', $event)"
    @page="emit('page', $event)"
    @sort="emit('sort', $event)"
    @filter="emit('filter', $event)"
    @rowClick="emit('rowClick', $event)"
    @row-click="emit('row-click', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </DataTable>
</template>
