import type { AppCardModel, BadgeTone } from '@/shared/components'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'
import { richTextToPlain } from '@/modules/request-management/utils/richText'
import type { DashboardActivityDto, DashboardActivityType } from '../types/dashboard.types'

interface ActivityDisplay {
  label: string
  icon: string
  /** Classes of the icon tile on the dashboard card */
  iconClass: string
  badge: BadgeTone
}

const ACTIVITY_DISPLAY: Record<DashboardActivityType, ActivityDisplay> = {
  request: {
    label: 'Request',
    icon: 'pi pi-wallet',
    iconClass: 'bg-amber-50 text-amber-700',
    badge: 'warning',
  },
  approval: {
    label: 'Approval',
    icon: 'pi pi-check-circle',
    iconClass: 'bg-green-50 text-semantic-success',
    badge: 'success',
  },
  member: {
    label: 'Member',
    icon: 'pi pi-user-plus',
    iconClass: 'bg-brand-primary-light text-brand-primary',
    badge: 'brand',
  },
  fund: {
    label: 'Fund',
    icon: 'pi pi-money-bill',
    iconClass: 'bg-green-50 text-semantic-success',
    badge: 'success',
  },
  event: {
    label: 'Event',
    icon: 'pi pi-calendar',
    iconClass: 'bg-brand-primary-light text-brand-primary',
    badge: 'brand',
  },
}

const OTHER_ACTIVITY: ActivityDisplay = {
  label: 'Other',
  icon: 'pi pi-bell',
  iconClass: 'bg-neutral-background text-neutral-text-secondary',
  badge: 'neutral',
}

/** Label, icon and colours of an activity type; a type the portal does not know shows as "Other" */
export const activityDisplay = (type: string): ActivityDisplay =>
  ACTIVITY_DISPLAY[type as DashboardActivityType] ?? OTHER_ACTIVITY

export const ACTIVITY_TABS: {
  value: 'All' | DashboardActivityType
  title: string
  testId: string
}[] = [
  { value: 'All', title: 'All', testId: 'filter-activity-all' },
  { value: 'request', title: 'Requests', testId: 'filter-activity-request' },
  { value: 'approval', title: 'Approvals', testId: 'filter-activity-approval' },
  { value: 'member', title: 'Members', testId: 'filter-activity-member' },
  { value: 'fund', title: 'Funds', testId: 'filter-activity-fund' },
  { value: 'event', title: 'Events', testId: 'filter-activity-event' },
]

/**
 * Plain text of an activity title or detail. The second pass removes tags that arrived escaped
 * (`&lt;p&gt;`), and a tag cut off at the end of a shortened text is dropped.
 */
export const activityText = (html?: string | null): string =>
  richTextToPlain(richTextToPlain(html)).replace(/\s*<\/?[a-z][^<>]*$/i, '')

export const toActivityCard = (activity: DashboardActivityDto): AppCardModel => {
  const { label, icon, badge } = activityDisplay(activity.type)
  return {
    title: activity.title,
    description: activity.detail,
    avatar: { icon, tone: badge },
    status: { label, tone: badge },
    meta: [
      { key: 'occurredAt', icon: 'pi pi-calendar', value: formatDateTimeIST(activity.occurredAt) },
    ],
  }
}
