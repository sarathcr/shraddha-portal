import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEventTypeHistory } from './useEventTypeHistory'

const loadHistory = vi.hoisted(() => vi.fn())

vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyDrawerVisible: { value: false },
    historyData: { value: [] },
    loading: { value: false },
    error: { value: null },
    historySubject: { value: null },
    loadHistory,
  }),
}))

beforeEach(() => vi.clearAllMocks())

describe('useEventTypeHistory', () => {
  it('opens From Request subject metadata', async () => {
    const history = useEventTypeHistory()

    await history.showHistory({
      id: 'event-type-1',
      eventTypeName: 'Community Event',
      name: 'Community Event',
      description: 'Community activity',
      isCustom: true,
    })

    expect(loadHistory).toHaveBeenCalledWith('eventType', 'event-type-1', {
      kind: 'eventType',
      name: 'Community Event',
      meta: ['From Request'],
      description: 'Community activity',
    })
  })

  it('opens Direct Creation metadata and a fallback description', async () => {
    const history = useEventTypeHistory()

    await history.showHistory({
      id: 'event-type-2',
      eventTypeName: 'Training Session',
      description: '',
      isCustom: false,
    })

    expect(loadHistory).toHaveBeenCalledWith('eventType', 'event-type-2', {
      kind: 'eventType',
      name: 'Training Session',
      meta: ['Direct Creation'],
      description: 'No description',
    })
  })
})
