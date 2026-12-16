import { reactive, type Ref, ref } from 'vue'
import { DASHBOARD_ACTIVITY_LIMIT } from '../config/dashboardPermissions'
import { dashboardService } from '../services/dashboard.services'
import type {
  DashboardActivityDto,
  DashboardEventDto,
  DashboardSummaryDto,
  DashboardTournamentDto,
  FinanceTrendDto,
  WidgetKey,
  WidgetStatus,
} from '../types/dashboard.types'

export interface WidgetState<T> {
  data: T | null
  status: WidgetStatus
  error: string | null
}

interface WidgetData {
  summary: DashboardSummaryDto
  finance: FinanceTrendDto
  events: DashboardEventDto[]
  activities: DashboardActivityDto[]
  tournaments: DashboardTournamentDto[]
}

const ROWS = 5

const loaders: { [K in WidgetKey]: () => Promise<WidgetData[K]> } = {
  summary: () => dashboardService.getSummary(),
  finance: () => dashboardService.getFinanceTrends(),
  events: () => dashboardService.getEvents(ROWS),
  activities: () => dashboardService.getActivities(DASHBOARD_ACTIVITY_LIMIT),
  tournaments: () => dashboardService.getTournaments(),
}

const isEmpty = (key: WidgetKey, data: unknown): boolean => {
  if (key === 'summary') return false
  if (key === 'finance') return (data as FinanceTrendDto).months.length === 0
  return Array.isArray(data) && data.length === 0
}

const ALL_KEYS = Object.keys(loaders) as WidgetKey[]

const isMockMode = (): boolean => import.meta.env.VITE_USE_MOCK_API === 'true'

/** Widgets whose dashboard endpoint exists on the live backend; the rest stay empty until wired */
const LIVE_KEYS: WidgetKey[] = ['events', 'activities', 'finance', 'summary']

const EMPTY_SUMMARY: DashboardSummaryDto = {
  totalEvents: 0,
  eventsPreviousPeriod: 0,
  totalFunds: 0,
  fundsPreviousPeriod: 0,
  activeMembers: 0,
  newMembersThisMonth: 0,
  pendingReviews: 0,
  urgentReviews: 0,
  sparks: { events: [], funds: [], members: [], reviews: [] },
}

const setLiveEmptyState = (key: WidgetKey, state: WidgetState<unknown>): void => {
  if (key === 'summary') {
    state.data = EMPTY_SUMMARY
    state.status = 'ready'
  } else if (key === 'finance') {
    state.data = { months: [] }
    state.status = 'empty'
  } else {
    state.data = []
    state.status = 'empty'
  }
  state.error = null
}

const errorMessage = (reason: unknown): string =>
  reason instanceof Error && reason.message ? reason.message : 'Something went wrong.'

export interface UseDashboardReturn {
  widgets: { [K in WidgetKey]: WidgetState<WidgetData[K]> }
  loadAll: (keys: WidgetKey[]) => Promise<void>
  retry: (key: WidgetKey) => Promise<void>
  loading: Ref<boolean>
}

/** Per-widget `{ data, status, error }`; one failing request never affects the others */
export function useDashboard(): UseDashboardReturn {
  const widgets = reactive(
    Object.fromEntries(
      ALL_KEYS.map((key) => [key, { data: null, status: 'loading', error: null }]),
    ),
  ) as UseDashboardReturn['widgets']
  const loading = ref(false)

  const load = async (key: WidgetKey): Promise<void> => {
    const state = widgets[key] as WidgetState<unknown>
    state.status = 'loading'
    state.error = null
    if (!isMockMode() && !LIVE_KEYS.includes(key)) {
      setLiveEmptyState(key, state)
      return
    }
    try {
      const data = await loaders[key]()
      state.data = data
      state.status = isEmpty(key, data) ? 'empty' : 'ready'
    } catch (reason) {
      state.data = null
      state.error = errorMessage(reason)
      state.status = 'error'
    }
  }

  const loadAll = async (keys: WidgetKey[]): Promise<void> => {
    loading.value = true
    await Promise.allSettled(keys.map(load))
    loading.value = false
  }

  return { widgets, loadAll, retry: load, loading }
}
