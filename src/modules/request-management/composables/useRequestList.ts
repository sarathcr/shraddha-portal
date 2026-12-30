import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useHasList } from '@/shared/composables/useHasList'
import type { ColumnDef } from '@/shared/types/baseTable.types'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import { REQUEST_STATUS_TABS } from '@/modules/request-management/utils/statusTabs'
import {
  buildRequestFilterMap,
  formatListDate,
  toRequesterOptions,
  useServerList,
} from './useListPaging'

// Searching and filtering live in the toolbar. The API contract defines no sorting.
const REQUEST_COLUMNS: ColumnDef[] = [
  { key: 'title', label: 'Request Title', sortable: false },
  { key: 'createdBy', label: 'Requested By', sortable: false },
  { key: 'createdAtFormatted', label: 'Submitted Date', sortable: false },
  { key: 'status', label: 'Status', sortable: false },
]

const formatRequestRows = (items: RequestDto[]) =>
  items.map((req) => ({ ...req, createdAtFormatted: formatListDate(req.createdAt) }))

export function useRequestList() {
  const router = useRouter()
  const store = useRequestStore()
  const {
    requests,
    requestsTotal: totalRecords,
    requestsLoading: loading,
    requestsError: error,
  } = storeToRefs(store)

  const list = useServerList(
    (query) => store.loadMyRequests(query),
    ({ search, status }) => buildRequestFilterMap({ search, status }),
  )

  watch(list.selectedStatus, () => {
    void list.resetToFirstPage()
  })

  // Stays true when only a search or status filter is empty, so the user can still change it
  const hasRequests = ref(false)
  watch(
    requests,
    () => {
      if (error.value) return
      const unfiltered = !list.appliedSearch.value && list.selectedStatus.value === 'All'
      if (totalRecords.value > 0) hasRequests.value = true
      else if (unfiltered) hasRequests.value = false
    },
    { immediate: true },
  )

  const requesterSelectOptions = computed(() =>
    toRequesterOptions(requests.value, list.selectedRequester.value),
  )

  // This list only ever holds the caller's own requests, and the API has no requester filter for it
  const filteredRequests = computed(() =>
    list.selectedRequester.value === 'All'
      ? requests.value
      : requests.value.filter((r) => r.createdBy === list.selectedRequester.value),
  )

  const hasList = useHasList({
    isSettled: () => !loading.value && !error.value,
    isEmpty: () => requests.value.length === 0 && totalRecords.value === 0,
    isFiltered: () => Boolean(list.searchQuery.value.trim()) || list.selectedStatus.value !== 'All',
  })

  return {
    ...list,
    hasList,
    requests,
    loading,
    error,
    totalRecords,
    hasRequests,
    statusTabs: REQUEST_STATUS_TABS,
    requesterSelectOptions,
    columns: REQUEST_COLUMNS,
    tableRows: computed(() => formatRequestRows(filteredRequests.value)),
    filteredRequests,
    reloadAfterDelete: () =>
      list.reloadAfterRemoval(() => !store.requestsError && !store.requests.length),
    navigateToCreate: () => router.push('/requests/new'),
    navigateToDetail: (id: string) => router.push(`/requests/${id}`),
  }
}
