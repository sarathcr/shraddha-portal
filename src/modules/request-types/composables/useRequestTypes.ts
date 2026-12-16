import { ref, type Ref } from 'vue'
import { requestTypeService } from '../services/requestTypeService'
import type { RequestType } from '../types/requestType.types'

export interface LazyEvent {
  first: number
  rows: number
  sortField?: unknown
  sortOrder?: number | null
}

export interface UseRequestTypes {
  rows: Ref<RequestType[]>
  loading: Ref<boolean>
  loadError: Ref<string | null>
  totalRecords: Ref<number>
  pageSize: Ref<number>
  onLazyLoad: (event: LazyEvent) => Promise<void>
  reload: () => Promise<void>
}

export function useRequestTypes(): UseRequestTypes {
  const rows = ref<RequestType[]>([])
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const totalRecords = ref(0)
  const pageSize = ref(10)
  const pageNumber = ref(1)
  const sortedColumns = ref<{ active: string | undefined; direction: string }[]>([])

  const reload = async (): Promise<void> => {
    loading.value = true
    loadError.value = null
    try {
      const page = await requestTypeService.list({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        multiSortedColumns: sortedColumns.value,
      })
      rows.value = page.items
      totalRecords.value = page.totalRecords
    } catch (err) {
      rows.value = []
      loadError.value = err instanceof Error ? err.message : 'Failed to load request types.'
    } finally {
      loading.value = false
    }
  }

  const onLazyLoad = async (event: LazyEvent): Promise<void> => {
    pageSize.value = event.rows
    pageNumber.value = Math.floor(event.first / event.rows) + 1
    sortedColumns.value =
      typeof event.sortField === 'string' && event.sortOrder
        ? [{ active: event.sortField, direction: event.sortOrder === 1 ? 'asc' : 'desc' }]
        : []
    await reload()
  }

  return { rows, loading, loadError, totalRecords, pageSize, onLazyLoad, reload }
}
