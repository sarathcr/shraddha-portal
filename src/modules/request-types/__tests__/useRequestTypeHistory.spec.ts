import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useRequestTypeHistory } from '../composables/useRequestTypeHistory'
import { getHistoryByEntity } from '@/shared/services/historyService'
import type { RequestType } from '../types/requestType.types'

vi.mock('@/shared/services/historyService', () => ({ getHistoryByEntity: vi.fn() }))
const load = getHistoryByEntity as unknown as ReturnType<typeof vi.fn>

const row: RequestType = {
  id: 3,
  name: 'Event Booking',
  description: null,
  requiresEventLogistics: true,
  isActive: false,
}

describe('useRequestTypeHistory', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads history for the row and builds the summary subject', async () => {
    load.mockResolvedValue([{ id: 1, action: 'Created', user: 'A', date: '2026-10-20' }])
    const h = useRequestTypeHistory()
    await h.showHistory(row)

    expect(load).toHaveBeenCalledWith('requestType', 3)
    expect(h.historyDrawerVisible.value).toBe(true)
    expect(h.historyData.value).toHaveLength(1)
    expect(h.historySubject.value).toEqual({
      kind: 'requestType',
      name: 'Event Booking',
      meta: ['Scheduled'],
      status: false,
    })
  })

  it('shows General for non-logistics types and surfaces load errors', async () => {
    load.mockRejectedValue(new Error('boom'))
    const h = useRequestTypeHistory()
    await h.showHistory({ ...row, requiresEventLogistics: false })

    expect(h.historySubject.value?.meta).toEqual(['General'])
    expect(h.error.value).toBe('Unable to load history. Please try again.')
    expect(h.historyData.value).toEqual([])
  })

  it('keeps only the latest request when switching rows quickly', async () => {
    let resolveA: (v: unknown[]) => void = () => {}
    load.mockReturnValueOnce(new Promise((r) => (resolveA = r)))
    load.mockResolvedValueOnce([{ id: 'b', action: 'Created', user: 'B', date: '2026-10-21' }])
    const h = useRequestTypeHistory()
    const a = h.showHistory(row)
    await h.showHistory({ ...row, id: 4, name: 'Other' })
    resolveA([{ id: 'a', action: 'Created', user: 'A', date: '2026-10-20' }])
    await a

    expect(h.historyData.value.map((e) => e.id)).toEqual(['b'])
    expect(h.historySubject.value?.name).toBe('Other')
  })
})
