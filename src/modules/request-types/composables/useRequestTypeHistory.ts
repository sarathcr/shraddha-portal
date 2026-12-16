import { useHistory } from '@/shared/composables/useHistory'
import type { RequestType } from '../types/requestType.types'

/** History drawer state for the Request Types listing. */
export function useRequestTypeHistory(): ReturnType<typeof useHistory> & {
  showHistory: (row: RequestType) => Promise<void>
} {
  const history = useHistory()
  const showHistory = (row: RequestType): Promise<void> =>
    history.loadHistory('requestType', row.id, {
      kind: 'requestType',
      name: row.name,
      meta: [row.requiresEventLogistics ? 'Scheduled' : 'General'],
      status: row.isActive,
    })
  return { ...history, showHistory }
}
