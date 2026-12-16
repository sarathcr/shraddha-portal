import type {
  DashboardActivityDto,
  DashboardEventDto,
  DashboardSummaryDto,
  DashboardTournamentDto,
  FinanceTrendDto,
} from '@/modules/dashboard/types/dashboard.types'
import { mockEventList } from './events.fixture'
import { mockEventTypesFixture } from './event-types.fixture'
import {
  MOCK_ACTIVE_COMMITTEE_ID,
  findMockFinanceCommittee,
  getMockToday,
  monthSummary,
  monthsInCommitteePeriod,
} from './fundCollection.fixture'
import { loadRecords } from './requestMockStore'

const MONTHS_SHOWN = 6

const eventTypeName = (id: string): string =>
  mockEventTypesFixture.find((type) => type.id === id)?.name ?? 'Event'

/** Same events as the Events page, newest first */
export const dashboardEvents = (limit = 5): DashboardEventDto[] =>
  [...mockEventList]
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .slice(0, limit)
    .map((event) => ({
      id: event.id,
      name: event.name,
      eventTypeName: eventTypeName(event.eventTypeId),
      startDate: event.startDate,
      endDate: event.endDate,
      status: event.status,
    }))

/** Contributions come from the Fund Collection fixture; the other series are dashboard-only */
export const dashboardFinanceTrends = (): FinanceTrendDto => {
  const committee = findMockFinanceCommittee(MOCK_ACTIVE_COMMITTEE_ID)
  const months = committee ? monthsInCommitteePeriod(committee, getMockToday()) : []
  return {
    months: months
      .slice(0, MONTHS_SHOWN)
      .reverse()
      .map((month, index) => ({
        month,
        contributions: monthSummary(MOCK_ACTIVE_COMMITTEE_ID, month).collectedAmount ?? 0,
        sponsorships: 4000 + index * 1500,
        eventExpenses: 3000 + ((index * 2500) % 7000),
      })),
  }
}

export const dashboardSummary = (): DashboardSummaryDto => {
  const trends = dashboardFinanceTrends().months
  const funds = trends.map((month) => month.contributions)
  const totalFunds = funds.reduce((total, value) => total + value, 0)
  const records = loadRecords()
  return {
    totalEvents: mockEventList.length,
    eventsPreviousPeriod: Math.max(mockEventList.length - 1, 0),
    totalFunds,
    fundsPreviousPeriod: Math.round(totalFunds * 0.92),
    activeMembers: 128,
    newMembersThisMonth: 12,
    pendingReviews: records.filter((r) => r.status === 'Pending').length,
    urgentReviews: records.filter((r) => r.status === 'ConcernRaised').length,
    sparks: {
      events: [3, 4, 4, 5, 5, mockEventList.length],
      funds: funds.length ? funds : [0],
      members: [104, 110, 116, 120, 124, 128],
      reviews: [2, 4, 3, 5, 4, records.filter((r) => r.status === 'Pending').length],
    },
  }
}

const hoursAgo = (hours: number): string =>
  new Date(getMockToday().getTime() - hours * 3_600_000).toISOString()

export const dashboardActivities = (limit = 10): DashboardActivityDto[] =>
  [
    {
      id: 'act-1',
      type: 'request',
      title: 'Justin Thomas requested ₹ 200 for event refreshments',
      occurredAt: hoursAgo(0.2),
    },
    {
      id: 'act-2',
      type: 'approval',
      title: 'Equipment budget for Shuttlecocks was approved',
      occurredAt: hoursAgo(2),
    },
    {
      id: 'act-3',
      type: 'member',
      title: 'New member registration completed: Alex Doe',
      occurredAt: hoursAgo(26),
    },
    {
      id: 'act-4',
      type: 'fund',
      title: 'Monthly contributions marked as collected',
      occurredAt: hoursAgo(28),
    },
    {
      id: 'act-5',
      type: 'event',
      title: 'Monthly Committee Minutes published for review',
      occurredAt: hoursAgo(30),
    },
  ].slice(0, limit) as DashboardActivityDto[]

export const dashboardTournaments = (): DashboardTournamentDto[] => [
  {
    id: 'trn-1',
    title: 'Inter-Department Badminton Championship',
    startDate: '2026-07-10',
    endDate: '2026-08-20',
    progress: 68,
    status: 'In Progress',
    participantsCount: 32,
  },
  {
    id: 'trn-2',
    title: 'Table Tennis Monsoon Cup 2026',
    startDate: '2026-09-05',
    endDate: '2026-09-28',
    progress: 20,
    status: 'Upcoming',
    participantsCount: 24,
  },
  {
    id: 'trn-3',
    title: 'Annual Cricket League 2025',
    startDate: '2025-01-15',
    endDate: '2025-02-28',
    progress: 100,
    status: 'Completed',
    participantsCount: 64,
  },
]
