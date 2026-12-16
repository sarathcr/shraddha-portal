import { describe, it, expect } from 'vitest'
import {
  dashboardActivities,
  dashboardEvents,
  dashboardFinanceTrends,
  dashboardSummary,
  dashboardTournaments,
} from './dashboard.fixture'
import { mockEventList } from './events.fixture'
import { matchMockRoute } from '../mockRegistry'
import { isMockHttpResponse } from '../mockHttpResponse'

const STATUSES = ['Pending', 'Scheduled', 'Postponed', 'Cancelled', 'Ongoing', 'Completed']

describe('dashboard fixtures match the DTOs', () => {
  it('summary', () => {
    const s = dashboardSummary()
    for (const key of [
      'totalEvents',
      'eventsPreviousPeriod',
      'totalFunds',
      'fundsPreviousPeriod',
      'activeMembers',
      'newMembersThisMonth',
      'pendingReviews',
      'urgentReviews',
    ] as const)
      expect(typeof s[key]).toBe('number')
    for (const spark of Object.values(s.sparks))
      expect(spark.every((n) => typeof n === 'number')).toBe(true)
  })

  it('totals equal the source fixtures', () => {
    expect(dashboardSummary().totalEvents).toBe(mockEventList.length)
    const contributions = dashboardFinanceTrends().months.reduce((t, m) => t + m.contributions, 0)
    expect(dashboardSummary().totalFunds).toBe(contributions)
  })

  it('finance trends are chronological YYYY-MM months', () => {
    const { months } = dashboardFinanceTrends()
    expect(months.map((m) => m.month)).toEqual([...months.map((m) => m.month)].sort())
    months.forEach((m) => expect(m.month).toMatch(/^\d{4}-\d{2}$/))
  })

  it('events, activities and tournaments', () => {
    const events = dashboardEvents(3)
    expect(events).toHaveLength(3)
    events.forEach((e) => expect(STATUSES).toContain(e.status))
    expect(dashboardActivities(2)).toHaveLength(2)
    dashboardActivities().forEach((a) => expect(Date.parse(a.occurredAt)).not.toBeNaN())
    dashboardTournaments().forEach((t) => {
      expect(t.progress).toBeGreaterThanOrEqual(0)
      expect(t.progress).toBeLessThanOrEqual(100)
    })
  })
})

describe('dashboard mock routes', () => {
  it.each([
    '/dashboard/summary',
    '/dashboard/finance-trends',
    '/dashboard/events?limit=5',
    '/dashboard/activities?limit=10',
    '/dashboard/tournaments',
  ])('resolves GET %s', async (url) => {
    const response = await matchMockRoute(url, 'GET')
    expect(isMockHttpResponse(response)).toBe(true)
    const body = response as { status: number; data: { succeeded: boolean; data: unknown } }
    expect(body.status).toBe(200)
    expect(body.data.succeeded).toBe(true)
    expect(body.data.data).toBeDefined()
  })

  it('honours the limit', async () => {
    const response = (await matchMockRoute('/dashboard/events?limit=2', 'GET')) as {
      data: { data: unknown[] }
    }
    expect(response.data.data).toHaveLength(2)
  })
})
