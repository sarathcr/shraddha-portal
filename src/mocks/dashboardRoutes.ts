import type { MockRoute } from './mockRegistry'
import { jsonResponse, queryParam } from './mockRouteUtils'
import { match } from './collectionRouteUtils'
import {
  dashboardActivities,
  dashboardEvents,
  dashboardFinanceTrends,
  dashboardSummary,
  dashboardTournaments,
} from './fixtures/dashboard.fixture'

const ok = <T>(data: T) => jsonResponse(200, { succeeded: true, message: null, data })
const limitOf = (url: string, fallback: number): number =>
  Math.max(1, Number(queryParam(url, 'limit')) || fallback)

/** `GET /dashboard/*`: the proposed contract for the future dashboard endpoints */
export const dashboardRoutes: MockRoute[] = [
  {
    pathMatcher: match('GET', '\\/dashboard\\/summary\\/?(?:\\?|$)'),
    handler: () => ok(dashboardSummary()),
  },
  {
    pathMatcher: match('GET', '\\/dashboard\\/finance-trends\\/?(?:\\?|$)'),
    handler: () => ok(dashboardFinanceTrends()),
  },
  {
    pathMatcher: match('GET', '\\/dashboard\\/events\\/?(?:\\?|$)'),
    handler: (url) => ok(dashboardEvents(limitOf(url, 5))),
  },
  {
    pathMatcher: match('GET', '\\/dashboard\\/activities\\/?(?:\\?|$)'),
    handler: (url) => ok(dashboardActivities(limitOf(url, Infinity))),
  },
  {
    pathMatcher: match('GET', '\\/dashboard\\/tournaments\\/?(?:\\?|$)'),
    handler: () => ok(dashboardTournaments()),
  },
]
