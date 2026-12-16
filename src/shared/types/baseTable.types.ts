export type {
  DataTablePageEvent,
  DataTableSortEvent,
  DataTableFilterEvent,
  DataTableFilterMeta,
  DataTableSortMeta,
  DataTableRowClickEvent,
} from 'primevue/datatable'

export interface ColumnDef {
  key: string
  label: string
  type?: 'text' | 'select' | 'multi-select' | 'status' | 'date' | 'toggle' | 'custom'
  options?: { label: string; value: string }[]
  filterable?: boolean
  sortable?: boolean
  backendKey?: string
  required?: boolean
  filterOption?: unknown
  useToggle?: boolean
  useDateFilter?: boolean
  useMultiSelect?: boolean
  showFilterMatchModes?: boolean
  showFilterOperator?: boolean
  showAddButton?: boolean
  style?: string | Record<string, string | number>
  headerClass?: string
  class?: string
  minWidth?: string
}

export interface RowData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any
}
