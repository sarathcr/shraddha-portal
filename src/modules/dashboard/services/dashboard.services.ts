import { api } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import { unwrap } from '@/modules/request-management/services/requestService'
import { activityText } from '../utils/activityDisplay'
import type {
  DashboardActivityDto,
  DashboardEventDto,
  DashboardSummaryDto,
  DashboardTournamentDto,
  FinanceTrendDto,
} from '../types/dashboard.types'

const BASE = '/dashboard'

async function get<T>(path: string, fallback: string): Promise<T> {
  const { data } = await api.get<ApiResponse<T>>(`${BASE}/${path}`)
  return unwrap(data, fallback)
}

export const dashboardService = {
  getSummary: (): Promise<DashboardSummaryDto> =>
    get('summary', 'Failed to load the dashboard summary.'),
  getFinanceTrends: (): Promise<FinanceTrendDto> =>
    get('finance-trends', 'Failed to load the financial stream.'),
  getEvents: (limit = 5): Promise<DashboardEventDto[]> =>
    get(`events?limit=${limit}`, 'Failed to load recent events.'),
  /**
   * Without `limit` the API decides how many to return. Titles and details can quote rich text, so
   * their HTML is removed here for every screen.
   */
  getActivities: async (limit?: number): Promise<DashboardActivityDto[]> => {
    const activities = await get<DashboardActivityDto[]>(
      limit === undefined ? 'activities' : `activities?limit=${limit}`,
      'Failed to load recent activity.',
    )
    return activities.map((activity) => ({
      ...activity,
      title: activityText(activity.title),
      detail: activityText(activity.detail),
    }))
  },
  getTournaments: (): Promise<DashboardTournamentDto[]> =>
    get('tournaments', 'Failed to load tournaments.'),
}
