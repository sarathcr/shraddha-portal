import { computed, onMounted, ref } from 'vue'
import type { ViewMode } from '@/shared/components'
import { dashboardService } from '../services/dashboard.services'
import type { DashboardActivityDto, DashboardActivityType } from '../types/dashboard.types'

/** The activities page: one request, then type tabs and search in the browser, as the API has neither */
export function useActivityList() {
  const activities = ref<DashboardActivityDto[]>([])
  const loading = ref(true)
  const error = ref<string | null>(null)
  const selectedType = ref<'All' | DashboardActivityType>('All')
  const searchQuery = ref('')
  const appliedSearch = ref('')
  const viewMode = ref<ViewMode>('table')

  const load = async (): Promise<void> => {
    loading.value = true
    error.value = null
    try {
      activities.value = await dashboardService.getActivities()
    } catch (reason) {
      activities.value = []
      error.value =
        reason instanceof Error && reason.message
          ? reason.message
          : 'Failed to load recent activity.'
    } finally {
      loading.value = false
    }
  }

  const filteredActivities = computed(() => {
    const query = appliedSearch.value.toLowerCase()
    return activities.value.filter(
      (item) =>
        (selectedType.value === 'All' || item.type === selectedType.value) &&
        (!query || `${item.title} ${item.detail ?? ''}`.toLowerCase().includes(query)),
    )
  })

  const applySearch = (query: string): void => {
    appliedSearch.value = query.trim()
  }

  const hasList = computed(() => activities.value.length > 0)
  /** Changes with the filters, so the table starts again on its first page */
  const tableKey = computed(() => `${selectedType.value}|${appliedSearch.value}`)

  onMounted(load)

  return {
    loading,
    error,
    hasList,
    selectedType,
    searchQuery,
    applySearch,
    viewMode,
    filteredActivities,
    tableKey,
    retry: load,
  }
}
