<script setup lang="ts">
import { computed, useSlots } from 'vue'
import type {
  ColumnDef,
  RowData,
  DataTablePageEvent,
  DataTableSortEvent,
  DataTableFilterEvent,
} from '@/shared/types/baseTable.types'
import ActionButton from './ActionButton.vue'
import AppColumn from './AppColumn.vue'
import AppDataTable from './AppDataTable.vue'
import BaseTableCellEditor from './BaseTableCellEditor.vue'
import BaseTableCellViewer from './BaseTableCellViewer.vue'
import BaseTableFilterInput from './BaseTableFilterInput.vue'
import NoData from './NoData.vue'
import BaseTableSkeleton from './skeletons/BaseTableSkeleton.vue'
import { useBaseTableState } from '@/shared/composables/useBaseTableState'

const props = withDefaults(
  defineProps<{
    columns: ColumnDef[]
    rows: RowData[]
    unremovableRoleId?: string | null
    totalRecords?: number
    rowsPerPage?: number
    /** Index of the first row shown on mount, for a table remounted on a later page */
    initialFirst?: number
    editableRow?: RowData | null
    statusOptions?: { label: string; value: string }[]
    multiSelectOption?: { label: string; value: string }[]
    loading?: boolean
    /** Placeholder rows shown while loading (default and max 5, so the skeleton fits the screen) */
    skeletonRows?: number
    saveDisabled?: boolean
    paginator?: boolean
    minWidth?: string
    rowClickable?: boolean
    lazy?: boolean
    selectable?: boolean
    selectedRows?: RowData[]
  }>(),
  {
    lazy: true,
  },
)

const emit = defineEmits<{
  (e: 'save', row: RowData): void
  (e: 'cancel'): void
  (e: 'lazy:load', event: DataTablePageEvent | DataTableSortEvent | DataTableFilterEvent): void
  (e: 'delete', row: RowData): void
  (e: 'update:permissions', value: string[]): void
  (e: 'row-click', row: RowData): void
  (e: 'update:selectedRows', value: RowData[]): void
}>()

const selectedRowsModel = computed({
  get: () => props.selectedRows ?? [],
  set: (value: RowData[]) => emit('update:selectedRows', value),
})

const {
  tempRow,
  tableFilters,
  sortField,
  sortOrder,
  first,
  internalPageSize,
  dynamicRowsPerPageOptions,
  showPaginator,
  saveEdit,
  cancelEdit,
  isEditing,
  onPageChange,
  onSortChange,
  onFilterChange,
  onRowClick,
} = useBaseTableState(props, emit)

const slots = useSlots()
const hasActionsSlot = computed((): boolean => !!slots.actions)
const hasTableHeaderSlot = computed((): boolean => !!slots['table-header'])
const tableHeaderClass =
  '!whitespace-nowrap !border-b !border-neutral-divider !bg-neutral-divider !px-4 !py-4 !text-left !text-role-label !font-semibold !uppercase !tracking-[0.06em] !text-neutral-text-secondary sm:first:!pl-4 sm:last:!pr-6'
const tableBodyClass = '!px-4 !py-4 !text-neutral-text sm:first:!pl-4 sm:last:!pr-6'
</script>

<template>
  <div
    class="baseTable flex flex-col justify-between overflow-hidden shrink-0"
    :class="{ 'is-clickable': props.rowClickable }"
  >
    <div
      v-if="hasTableHeaderSlot"
      class="baseTable__header flex min-h-[72px] items-center justify-between border-b border-neutral-divider bg-neutral-surface p-4 sm:px-6 sm:py-4"
    >
      <slot name="table-header"></slot>
    </div>

    <!-- SKELETON STATE -->
    <BaseTableSkeleton
      v-if="props.loading"
      :columns="props.columns"
      :hasActionsSlot="hasActionsSlot"
      :rowsCount="props.skeletonRows"
    />

    <!-- DATA STATE -->
    <AppDataTable
      v-else
      v-model:filters="tableFilters"
      :value="props.rows"
      v-model:selection="selectedRowsModel"
      dataKey="id"
      class="p-datatable-sm w-full text-left font-poppins"
      :lazy="props.lazy"
      :paginator="showPaginator"
      :rows="internalPageSize"
      :totalRecords="props.totalRecords"
      :rowsPerPageOptions="dynamicRowsPerPageOptions"
      :first="first"
      :sortField="sortField"
      :sortOrder="sortOrder"
      filterDisplay="menu"
      scrollable
      :tableStyle="{ minWidth: props.minWidth || '56rem' }"
      :rowClass="props.rowClickable ? () => 'cursor-pointer' : undefined"
      @page="onPageChange"
      @sort="onSortChange"
      @filter="onFilterChange"
      @row-click="onRowClick"
    >
      <template #empty>
        <slot name="empty">
          <NoData title="No records found" />
        </slot>
      </template>

      <AppColumn
        v-if="props.selectable"
        selectionMode="multiple"
        :headerClass="tableHeaderClass"
        :bodyClass="tableBodyClass"
        class="baseTable__selection-column w-12"
      />

      <!-- DYNAMIC COLUMNS -->
      <AppColumn
        v-for="col in props.columns"
        :key="col.key"
        :field="col.key"
        :filterField="col.backendKey || col.key"
        :header="col.label"
        :sortable="col.sortable ?? true"
        :showFilterMenu="col.filterable ?? false"
        :showFilterMatchModes="col.showFilterMatchModes ?? false"
        :showFilterOperator="col.showFilterOperator ?? false"
        :showAddButton="col.showAddButton ?? false"
        :headerClass="tableHeaderClass"
        :bodyClass="tableBodyClass"
        :pt="{ filterOverlay: { class: 'mx-[15px]' } }"
        :style="col.style"
      >
        <template v-if="col.filterable" #filter="{ filterModel, filterCallback }">
          <BaseTableFilterInput v-model="filterModel.value" :col="col" @filter="filterCallback()" />
        </template>

        <template #body="{ data }">
          <slot
            v-if="slots[`body-${col.key}`]"
            :name="`body-${col.key}`"
            :row="data"
            :value="data[col.key]"
          />
          <BaseTableCellEditor
            v-else-if="isEditing(data)"
            v-model="tempRow[col.key]"
            :col="col"
            :statusOptions="props.statusOptions"
            :multiSelectOption="props.multiSelectOption"
          />
          <BaseTableCellViewer v-else :col="col" :value="data[col.key]" />
        </template>
      </AppColumn>

      <!-- ROW ACTIONS -->
      <AppColumn
        v-if="hasActionsSlot || props.editableRow !== undefined"
        header="Actions"
        class="baseTable__actions-column w-[100px] !whitespace-nowrap !text-center"
        :headerClass="`${tableHeaderClass} baseTable__actions-header !text-center`"
      >
        <template #body="{ data }">
          <div v-if="isEditing(data)" class="baseTable__actions-content flex items-center gap-1.5">
            <ActionButton icon="pi pi-check" variant="success" title="Save" @click="saveEdit()" />
            <ActionButton icon="pi pi-times" variant="danger" title="Cancel" @click="cancelEdit" />
          </div>
          <div v-else class="baseTable__actions-content flex items-center gap-1">
            <slot name="actions" :row="data" />
          </div>
        </template>
      </AppColumn>
    </AppDataTable>
  </div>
</template>

<style scoped>
.baseTable.is-clickable :deep(.p-datatable-tbody > tr) {
  cursor: pointer;
}
.baseTable :deep(.p-datatable-header-cell),
.baseTable :deep(.p-datatable-tbody > tr > td) {
  text-align: left;
}

.baseTable :deep(.p-datatable-header-cell) {
  transition: background-color 120ms ease;
}

.baseTable :deep(.p-datatable-header-cell:hover) {
  background-color: var(--color-brand-primary-light) !important;
}

.baseTable :deep(.p-datatable-header-cell:hover .p-datatable-column-title),
.baseTable :deep(.p-datatable-header-cell:hover .p-datatable-sort-icon),
.baseTable :deep(.p-datatable-header-cell:hover .p-datatable-filter-icon) {
  color: var(--color-brand-primary) !important;
}

.baseTable :deep(.p-datatable-tbody > tr:hover > td) {
  background-color: color-mix(
    in srgb,
    var(--color-brand-primary-light) 40%,
    var(--color-neutral-surface)
  );
}
.baseTable :deep(.p-datatable-column-header-content) {
  justify-content: flex-start;
}
.baseTable :deep(.baseTable__actions-header .p-datatable-column-header-content),
.baseTable :deep(.baseTable__actions-content) {
  justify-content: center;
}
.baseTable :deep(.p-datatable-sort-icon) {
  width: 0.625rem;
  height: 0.625rem;
}

.baseTable :deep(.baseTable__selection-column .p-checkbox-box) {
  border-color: var(--color-neutral-border) !important;
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    box-shadow 120ms ease;
}

.baseTable :deep(.baseTable__selection-column .p-checkbox-checked .p-checkbox-box),
.baseTable :deep(.baseTable__selection-column [data-p-checked='true'] .p-checkbox-box) {
  border-color: var(--color-brand-primary) !important;
  background-color: var(--color-brand-primary) !important;
}

.baseTable :deep(.baseTable__selection-column .p-checkbox-checked:hover .p-checkbox-box),
.baseTable :deep(.baseTable__selection-column [data-p-checked='true']:hover .p-checkbox-box) {
  border-color: var(--color-brand-primary-hover) !important;
  background-color: var(--color-brand-primary-hover) !important;
}

.baseTable :deep(.baseTable__selection-column .p-checkbox:focus-within .p-checkbox-box) {
  outline: 2px solid color-mix(in srgb, var(--color-brand-primary) 28%, transparent);
  outline-offset: 2px;
}
</style>
