import type { Ref } from 'vue'
import type { ViewMode } from '@/shared/components'
import type { ColumnDef } from '@/shared/types/baseTable.types'
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'

export interface EventType {
  id: string
  eventTypeName: string
  description: string
  isApproved?: boolean
  isCustom?: boolean
}

export interface UseEventTypesReturn {
  eventTypes: Ref<EventType[]>
  loading: Ref<boolean>
  error: Ref<string | null>
  fetchAllEventTypes: () => Promise<void>
}
export interface Event {
  id?: string
  name: string
  description: string
  committeeId: string
  eventTypeId: string
  eventTypeName?: string
  committeeName?: string
  requestName?: string
  requestId?: string
  startTime?: string
  endTime?: string
  venue?: string
  imageUrl?: string
  identityImageFile?: File
  startDate: string
  endDate: string
  status: 'Pending' | 'Scheduled' | 'Postponed' | 'Cancelled' | 'Ongoing' | 'Completed'
}

export interface UseEventsReturn {
  events: Ref<Event[]>
  loading: Ref<boolean>
  error: Ref<string | null>
  totalRecords: Ref<number>
  hasMore: Ref<boolean>
  loadEvents: (filters?: Record<string, string>) => Promise<void>
  loadMore: (filters?: Record<string, string>) => Promise<void>
  searchQuery: Ref<string>
  applySearch: (query: string) => void
  selectedStatus: Ref<'All' | Event['status']>
  viewMode: Ref<ViewMode>
  pageSize: Ref<number>
  pageNumber: Ref<number>
  goToPage: (pageNumber: number) => Promise<void>
  tableKey: Ref<number>
  onLazyLoad: (event: { first: number; rows: number }) => Promise<void>
  retry: () => Promise<void>
  statusTabs: { value: string; title: string; testId: string }[]
  columns: ColumnDef[]
  tableRows: Ref<Array<Event & { startDateTime: string; endDateTime: string }>>
  filteredEvents: Ref<Event[]>
  advancedFilterFields: Ref<FilterFieldConfig[]>
  advancedFilterValues: Ref<FilterValues>
  advancedFilterVisible: Ref<boolean>
  advancedFilterLoading: Ref<boolean>
  applyAdvancedFilters: (values: FilterValues) => void
  applySort: (
    field: 'name' | 'startDateTime' | 'endDateTime' | 'eventTypeName',
    direction: 'asc' | 'desc',
  ) => void
}

export type EventStatus =
  | 'Pending'
  | 'Scheduled'
  | 'Postponed'
  | 'Cancelled'
  | 'Ongoing'
  | 'Completed'

export interface CommitteeList {
  id: string
  name: string
  year?: string
  committeeId?: string
  committeeName?: string
  CommitteeId?: string
  CommitteeName?: string
  IsActive?: boolean | string | number
  isactive?: boolean | string | number
  isActive?: boolean | string | number
  status?: boolean | string | number
}

export interface EventFormPayload {
  name: string
  description: string
  committeeId: string
  eventTypeId: string
  requestId?: string
  startTime?: string
  endTime?: string
  venue: string
  startDate: string
  endDate: string
  status: EventStatus
  imageUrl?: string
}

export interface EventFormData {
  id?: string
  name: string
  description: string
  committeeId: string
  eventTypeId: string
  requestId?: string
  startTime?: string
  endTime?: string
  venue: string
  startDate: Date | null
  endDate: Date | null
  status: EventStatus | ''
  imageUrl?: string
  removeIdentityImage?: boolean
}

export interface EventGalleryImage {
  id: string | number
  name: string
  url: string
  size?: number
}
