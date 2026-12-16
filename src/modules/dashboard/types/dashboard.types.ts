/** Proposed contract for the dashboard endpoints. Money is INR, dates are ISO-8601 strings. */

export type EventModelStatus =
  | 'Pending'
  | 'Scheduled'
  | 'Postponed'
  | 'Cancelled'
  | 'Ongoing'
  | 'Completed'

/** What the dashboard shows: the model status, with a derived `Upcoming` */
export type DashboardEventStatus = Exclude<EventModelStatus, 'Scheduled'> | 'Upcoming'

export interface DashboardSummaryDto {
  totalEvents: number
  eventsPreviousPeriod: number
  totalFunds: number
  fundsPreviousPeriod: number
  activeMembers: number
  newMembersThisMonth: number
  pendingReviews: number
  urgentReviews: number
  sparks: { events: number[]; funds: number[]; members: number[]; reviews: number[] }
}

export interface FinanceMonthDto {
  /** YYYY-MM */
  month: string
  contributions: number
  sponsorships: number
  eventExpenses: number
}

export interface FinanceTrendDto {
  months: FinanceMonthDto[]
}

export interface DashboardEventDto {
  id: string
  name: string
  eventTypeName: string
  startDate: string
  endDate: string
  status: EventModelStatus
}

export type DashboardActivityType = 'request' | 'approval' | 'member' | 'fund' | 'event'

export interface DashboardActivityDto {
  id: string
  type: DashboardActivityType
  title: string
  detail?: string
  occurredAt: string
}

export type TournamentStatus = 'In Progress' | 'Upcoming' | 'Completed'

export interface DashboardTournamentDto {
  id: string
  title: string
  startDate: string
  endDate: string
  /** 0-100 */
  progress: number
  status: TournamentStatus
  participantsCount: number
}

export type WidgetKey = 'summary' | 'finance' | 'events' | 'activities' | 'tournaments'

export type WidgetStatus = 'loading' | 'error' | 'empty' | 'ready'
