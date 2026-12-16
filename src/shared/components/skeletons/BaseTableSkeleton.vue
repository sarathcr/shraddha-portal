<script setup lang="ts">
import AppColumn from '../AppColumn.vue'
import AppDataTable from '../AppDataTable.vue'
import AppSkeleton from '../AppSkeleton.vue'

const props = defineProps<{
  columnsCount?: number
  columns?: unknown[]
  hasActionsSlot?: boolean
  rowsCount?: number
}>()
const totalColumns =
  props.columnsCount || (props.columns ? props.columns.length + (props.hasActionsSlot ? 1 : 0) : 4)
// 5 rows keeps the table placeholder within one screen
const visibleRows = props.rowsCount && props.rowsCount < 5 ? props.rowsCount : 5
</script>

<template>
  <div class="base-table-skeleton">
    <AppDataTable
      :value="Array(visibleRows).fill({})"
      :paginator="false"
      :rows="visibleRows"
      dataKey="id"
      class="min-w-full"
      scrollable
    >
      <template #header>
        <div class="flex justify-between items-center w-full">
          <AppSkeleton width="8rem" height="3rem" class="mr-2"></AppSkeleton>
        </div>
      </template>

      <AppColumn v-for="i in Math.max(1, totalColumns - 1)" :key="i" style="min-width: 200px">
        <template #header>
          <AppSkeleton width="7rem" height="2rem" />
        </template>
        <template #body>
          <AppSkeleton />
        </template>
        <template #filter>
          <AppSkeleton width="100%" height="2rem" />
        </template>
      </AppColumn>

      <AppColumn style="min-width: 150px">
        <template #header>
          <AppSkeleton width="5rem" height="2rem" />
        </template>
        <template #body>
          <AppSkeleton width="5rem" height="2rem" />
        </template>
        <template #filter>
          <AppSkeleton width="100%" height="2rem" />
        </template>
      </AppColumn>
    </AppDataTable>
  </div>
</template>
