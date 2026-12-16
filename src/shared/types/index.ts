export * from './baseTable.types'
export * from './history.types'
export * from './advancedFilter.types'
export * from './appCard.types'

export interface ApiResponse<T = unknown> {
  success?: boolean
  succeeded?: boolean
  message?: string
  data?: T | null
  statusCode?: number
  pageNumber?: number
  pageSize?: number
  totalRecords?: number
  totalPages?: number
  errors?: string[] | null
}

export interface APIError {
  message: string
  error?: string
  code?: string | number
  status?: number
}
