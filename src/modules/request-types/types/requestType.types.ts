export interface RequestType {
  id: number | string
  name: string
  description: string | null
  requiresEventLogistics: boolean
  isActive: boolean
}

export type RequestTypePayload = Omit<RequestType, 'id'>

export interface RequestTypeListQuery {
  pageNumber: number
  pageSize: number
  multiSortedColumns?: { active: string | undefined; direction: string }[]
  filterMap?: Record<string, string>
}

export interface PagedRequestTypes {
  items: RequestType[]
  totalRecords: number
  pageNumber: number
  pageSize: number
}
