import type { RowData } from '@/shared/types/baseTable.model'

export interface EventType extends RowData {
  id: string
  name?: string
  eventTypeName: string
  description: string
  isApproved?: boolean
  isCustom: boolean
}
