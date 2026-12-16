import { useHistory } from '@/shared/composables/useHistory'
import type { EventType } from '@/modules/events/types/eventType.model'

/** History drawer state for the Event Types listing. */
export function useEventTypeHistory(): ReturnType<typeof useHistory> & {
  showHistory: (row: EventType) => Promise<void>
} {
  const history = useHistory()
  const showHistory = (row: EventType): Promise<void> =>
    history.loadHistory('eventType', row.id, {
      kind: 'eventType',
      name: row.name ?? row.eventTypeName,
      meta: [row.isCustom ? 'From Request' : 'Direct Creation'],
      description: row.description?.trim() || 'No description',
    })

  return { ...history, showHistory }
}
