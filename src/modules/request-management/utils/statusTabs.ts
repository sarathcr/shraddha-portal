import type { RequestStatus } from '@/modules/request-management/types/request.types'

export type RequestStatusFilter = RequestStatus | 'All'

/** Status tab strip shared by the Request and Approval lists, in the shape `AppTabList` takes. */
export const REQUEST_STATUS_TABS: {
  value: RequestStatusFilter
  title: string
  testId: string
}[] = [
  { value: 'All', title: 'All', testId: 'filter-status-all' },
  { value: 'Pending', title: 'Pending', testId: 'filter-status-pending' },
  { value: 'ConcernRaised', title: 'Concern Raised', testId: 'filter-status-concernraised' },
  { value: 'Approved', title: 'Approved', testId: 'filter-status-approved' },
  { value: 'Cancelled', title: 'Cancelled', testId: 'filter-status-cancelled' },
]
