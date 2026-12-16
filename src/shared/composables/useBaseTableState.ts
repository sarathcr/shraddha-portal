import { computed, reactive, ref, watch, onMounted } from 'vue'
import { FilterMatchMode, FilterOperator } from '@primevue/core/api'
import type {
  ColumnDef,
  RowData,
  DataTablePageEvent,
  DataTableSortEvent,
  DataTableFilterEvent,
  DataTableFilterMeta,
  DataTableRowClickEvent,
} from '@/shared/types/baseTable.types'

export interface BaseTableStateProps {
  columns: ColumnDef[]
  rows: RowData[]
  totalRecords?: number
  rowsPerPage?: number
  initialFirst?: number
  editableRow?: RowData | null
  paginator?: boolean
  rowClickable?: boolean
  lazy?: boolean
}

export function createInitialTableFilters(columns: ColumnDef[]): DataTableFilterMeta {
  const initialFilters: DataTableFilterMeta = {}
  columns.forEach((col) => {
    if (col.filterable) {
      const filterKey = col.backendKey || col.key
      const matchMode = col.useMultiSelect
        ? FilterMatchMode.IN
        : col.useToggle
          ? FilterMatchMode.EQUALS
          : FilterMatchMode.CONTAINS
      initialFilters[filterKey] = {
        operator: FilterOperator.AND,
        constraints: [{ value: null, matchMode }],
      }
    }
  })
  return initialFilters
}

export function calculateRowsPerPageOptions(total: number, currentSize: number): number[] {
  const options = new Set<number>()
  options.add(currentSize)
  if (total > 0) {
    for (let i = 5; i <= total; i += 5) options.add(i)
    options.add(Math.ceil(total / 5) * 5)
  } else {
    ;[5, 10, 20].forEach((opt) => options.add(opt))
  }
  return Array.from(options).sort((a, b) => a - b)
}

function useTablePagination(
  props: BaseTableStateProps,
  emitLazy: (e: DataTablePageEvent | DataTableSortEvent | DataTableFilterEvent) => void,
) {
  const sortField = ref<string | undefined>(undefined)
  const sortOrder = ref<1 | -1 | undefined>(undefined)
  const first = ref(props.initialFirst ?? 0)
  const internalPageSize = ref(props.rowsPerPage ?? 10)

  const dynamicRowsPerPageOptions = computed(() =>
    calculateRowsPerPageOptions(props.totalRecords || 0, internalPageSize.value),
  )

  const showPaginator = computed(() => {
    if (props.paginator === false) return false
    const count = props.totalRecords ?? props.rows.length
    return count > internalPageSize.value
  })

  const onPageChange = (e: DataTablePageEvent) => {
    first.value = e.first
    internalPageSize.value = e.rows
    emitLazy(e)
  }
  const onSortChange = (e: DataTableSortEvent) => {
    sortField.value = typeof e.sortField === 'string' ? e.sortField : undefined
    sortOrder.value = typeof e.sortOrder === 'number' ? (e.sortOrder as 1 | -1) : undefined
    emitLazy(e)
  }

  return {
    sortField,
    sortOrder,
    first,
    internalPageSize,
    dynamicRowsPerPageOptions,
    showPaginator,
    onPageChange,
    onSortChange,
  }
}

function useTableEditableRow(
  editableRowRef: () => RowData | null | undefined,
  emit: { (e: 'save', row: RowData): void; (e: 'cancel'): void },
) {
  const tempRow = reactive<RowData>({})
  watch(
    editableRowRef,
    (newRow) => {
      if (newRow) {
        Object.keys(tempRow).forEach((k) => delete tempRow[k])
        Object.assign(tempRow, JSON.parse(JSON.stringify(newRow)))
      }
    },
    { immediate: true },
  )
  return {
    tempRow,
    saveEdit: () => emit('save', tempRow),
    cancelEdit: () => emit('cancel'),
    isEditing: (row: RowData) => editableRowRef() !== null && editableRowRef()?.id === row.id,
  }
}

export function useBaseTableState(
  props: BaseTableStateProps,
  emit: {
    (e: 'save', row: RowData): void
    (e: 'cancel'): void
    (e: 'lazy:load', event: DataTablePageEvent | DataTableSortEvent | DataTableFilterEvent): void
    (e: 'row-click', row: RowData): void
  },
) {
  const tableFilters = ref<DataTableFilterMeta>({})
  const pagination = useTablePagination(props, (e) => emit('lazy:load', e))
  const editing = useTableEditableRow(() => props.editableRow, emit)

  const initFilters = () => {
    tableFilters.value = createInitialTableFilters(props.columns)
  }

  watch(() => props.columns, initFilters, { immediate: true })

  const onRowClick = (e: DataTableRowClickEvent) => {
    if (!props.rowClickable) return
    const target = e.originalEvent?.target as HTMLElement | null
    if (target?.closest('button, a, input, select, textarea, [role="button"]')) return
    emit('row-click', e.data as RowData)
  }

  onMounted(() => {
    initFilters()
    emit('lazy:load', {
      first: pagination.first.value,
      rows: pagination.internalPageSize.value,
      sortField: pagination.sortField.value,
      sortOrder: pagination.sortOrder.value,
      filters: tableFilters.value,
    } as unknown as DataTablePageEvent)
  })

  return {
    tableFilters,
    ...pagination,
    ...editing,
    onFilterChange: (e: DataTableFilterEvent) => emit('lazy:load', e),
    onRowClick,
  }
}
