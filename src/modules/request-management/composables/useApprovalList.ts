import { computed, watch, onMounted, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/core/auth/authStore'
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
import { useMockApproverSwitcher } from './useMockApproverSwitcher'

// Searching and filtering live in the toolbar. The API contract defines no sorting.
const APPROVAL_COLUMNS: ColumnDef[] = [
  { key: 'title', label: 'Request Title', sortable: false },
  { key: 'createdBy', label: 'Requested By', sortable: false },
  { key: 'createdAtFormatted', label: 'Submitted Date', sortable: false },
  { key: 'status', label: 'Status', sortable: false },
]

const formatApprovalRows = (items: RequestDto[]) =>
  items.map((req) => ({ ...req, createdAtFormatted: formatListDate(req.createdAt) }))

/**
 * A concern on the caller's own request is theirs to answer from the Requests screen, so it is left
 * out here. The creator cannot be one of the approvers, which makes status and creator enough.
 */
function useWithoutOwnConcerns(
  approvals: Readonly<Ref<RequestDto[]>>,
  total: Readonly<Ref<number>>,
) {
  const email = useAuthStore().user?.email?.toLowerCase()
  const isOwnConcern = (r: RequestDto): boolean =>
    r.status === 'ConcernRaised' && !!email && r.creatorEmail.toLowerCase() === email
  const visible = computed(() => approvals.value.filter((r) => !isOwnConcern(r)))
  // Only the loaded page can be checked, so the total drops by what this page hides
  const visibleTotal = computed(() => total.value - (approvals.value.length - visible.value.length))
  return { visible, visibleTotal }
}

export function useApprovalList() {
  const router = useRouter()
  const store = useRequestStore()
  const {
    approvals,
    approvalsTotal: totalRecords,
    approvalsLoading: loading,
    approvalsError: error,
  } = storeToRefs(store)

  const list = useServerList((query) => store.loadAssignedApprovals(query), buildRequestFilterMap)

  const { visible, visibleTotal } = useWithoutOwnConcerns(approvals, totalRecords)

  const switcher = useMockApproverSwitcher(() => {
    void list.resetToFirstPage()
  })

  watch([list.selectedStatus, list.selectedRequester], () => {
    void list.resetToFirstPage()
  })
  onMounted(() => {
    void switcher.loadSwitcher()
  })

  const hasList = useHasList({
    isSettled: () => !loading.value && !error.value,
    isEmpty: () => visible.value.length === 0 && visibleTotal.value === 0,
    isFiltered: () =>
      Boolean(list.searchQuery.value.trim()) ||
      list.selectedStatus.value !== 'All' ||
      list.selectedRequester.value !== 'All',
  })

  return {
    ...list,
    hasList,
    approvals,
    loading,
    error,
    totalRecords: visibleTotal,
    currentApprover: switcher.currentApprover,
    mockApproverUsers: switcher.mockApproverUsers,
    showRoleSwitcher: switcher.showRoleSwitcher,
    statusTabs: REQUEST_STATUS_TABS,
    requesterSelectOptions: computed(() =>
      toRequesterOptions(visible.value, list.selectedRequester.value),
    ),
    columns: APPROVAL_COLUMNS,
    tableRows: computed(() => formatApprovalRows(visible.value)),
    filteredApprovals: visible,
    navigateToDetail: async (id: string) => router.push(`/approvals/${id}`),
  }
}
