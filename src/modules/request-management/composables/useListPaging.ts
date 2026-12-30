import { computed, onMounted, ref } from 'vue'
import type { ViewMode } from '@/shared/components'
import type { RequestListQuery } from '@/modules/request-management/types/request.types'
import type { RequestStatusFilter } from '@/modules/request-management/utils/statusTabs'

interface LazyPageEvent {
  first: number
  rows: number
}

const DEFAULT_PAGE_SIZE = 10

/** Omits defaults, since every `filterMap` key is optional in the API contract. */
export function buildRequestFilterMap(filters: {
  search?: string
  status?: string
  requestedBy?: string
}): Record<string, string> {
  const filterMap: Record<string, string> = {}
  const search = filters.search?.trim()
  if (search) filterMap.search = search
  if (filters.status && filters.status !== 'All') filterMap.status = filters.status
  if (filters.requestedBy && filters.requestedBy !== 'All') {
    filterMap.requestedBy = filters.requestedBy
  }
  return filterMap
}

/** Server pagination shared by the Request and Approval lists. */
export function useListPaging(
  loadPage: (query: RequestListQuery) => Promise<void>,
  getFilterMap: () => Record<string, string>,
) {
  const pageNumber = ref(1)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  // BaseTable keeps its own paginator position, so remounting it is what returns it to page 1
  const tableKey = ref(0)

  const fetchPage = (): Promise<void> =>
    loadPage({
      pageNumber: pageNumber.value,
      pageSize: pageSize.value,
      filterMap: getFilterMap(),
    })

  const resetToFirstPage = (): Promise<void> => {
    pageNumber.value = 1
    tableKey.value++
    return fetchPage()
  }

  /** Reloads the shown page, stepping back when removing a record has left it empty. */
  const reloadAfterRemoval = async (isPageEmpty: () => boolean): Promise<void> => {
    await fetchPage()
    if (pageNumber.value === 1 || !isPageEmpty()) return
    pageNumber.value--
    tableKey.value++
    await fetchPage()
  }

  /** Where a remounted table has to start to show the current page. */
  const firstRow = computed(() => (pageNumber.value - 1) * pageSize.value)

  /**
   * BaseTable also emits this when it mounts. That event repeats the page already being
   * shown, so it is skipped to avoid requesting the same page twice.
   */
  const onLazyLoad = async (event: LazyPageEvent): Promise<void> => {
    const nextPage = Math.floor(event.first / event.rows) + 1
    if (nextPage === pageNumber.value && event.rows === pageSize.value) return
    pageNumber.value = nextPage
    pageSize.value = event.rows
    await fetchPage()
  }

  return {
    pageSize,
    firstRow,
    tableKey,
    fetchPage,
    resetToFirstPage,
    reloadAfterRemoval,
    onLazyLoad,
  }
}

export interface ListFilters {
  search: string
  status: RequestStatusFilter
  requestedBy: string
}

/** Toolbar state and server paging shared by both lists. Loads the first page on mount. */
export function useServerList(
  loadPage: (query: RequestListQuery) => Promise<void>,
  toFilterMap: (filters: ListFilters) => Record<string, string>,
) {
  const searchQuery = ref('')
  // Lists filter on the submitted search, not on every keystroke
  const appliedSearch = ref('')
  const selectedStatus = ref<RequestStatusFilter>('All')
  const selectedRequester = ref<string>('All')
  const viewMode = ref<ViewMode>('table')

  const paging = useListPaging(loadPage, () =>
    toFilterMap({
      search: appliedSearch.value,
      status: selectedStatus.value,
      requestedBy: selectedRequester.value,
    }),
  )

  const applySearch = (query: string): void => {
    appliedSearch.value = query
    void paging.resetToFirstPage()
  }

  onMounted(() => {
    void paging.fetchPage()
  })

  return {
    ...paging,
    retry: paging.fetchPage,
    searchQuery,
    appliedSearch,
    applySearch,
    selectedStatus,
    selectedRequester,
    viewMode,
  }
}

/** "Requested By" options from the loaded rows; the active choice always stays selectable. */
export function toRequesterOptions(
  rows: { createdBy: string }[],
  selected: string,
): { label: string; value: string }[] {
  const names = new Set(rows.map((r) => r.createdBy).filter(Boolean))
  if (selected !== 'All') names.add(selected)
  return ['All', ...Array.from(names).sort((a, b) => a.localeCompare(b))].map((r) => ({
    label: r === 'All' ? 'All Requesters' : r,
    value: r,
  }))
}

export const formatListDate = (iso?: string): string =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : ''
