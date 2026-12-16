import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useHistory } from './useHistory'
import type { HistoryEntry } from '@/shared/types/history.types'

const getHistoryByEntity = vi.hoisted(() => vi.fn())
vi.mock('@/shared/services/historyService', () => ({ getHistoryByEntity }))

const entry = (id: string): HistoryEntry => ({ id, action: 'Updated', user: 'Admin', date: '' })

describe('useHistory', () => {
  beforeEach(() => vi.clearAllMocks())

  it('opens the drawer, shows loading, then stores the entries', async () => {
    let resolve!: (v: HistoryEntry[]) => void
    getHistoryByEntity.mockReturnValue(new Promise((r) => (resolve = r)))
    const { historyDrawerVisible, historyData, loading, error, currentEntity, loadHistory } =
      useHistory()

    const pending = loadHistory('user', 'user-1001')
    expect(historyDrawerVisible.value).toBe(true)
    expect(loading.value).toBe(true)
    expect(currentEntity.value).toBe('user')
    expect(getHistoryByEntity).toHaveBeenCalledWith('user', 'user-1001')

    resolve([entry('a')])
    await pending
    expect(loading.value).toBe(false)
    expect(error.value).toBeNull()
    expect(historyData.value).toEqual([entry('a')])
  })

  it('handles an empty history', async () => {
    getHistoryByEntity.mockResolvedValue([])
    const { historyData, error, loadHistory } = useHistory()
    await loadHistory('user', 'user-1002')
    expect(historyData.value).toEqual([])
    expect(error.value).toBeNull()
  })

  it('sets an error when loading fails', async () => {
    getHistoryByEntity.mockRejectedValue(new Error('500'))
    const { historyData, loading, error, loadHistory } = useHistory()
    await loadHistory('user', 'user-1001')
    expect(loading.value).toBe(false)
    expect(error.value).toBeTruthy()
    expect(historyData.value).toEqual([])
  })

  it('clears the previous user entries and error when switching users', async () => {
    getHistoryByEntity.mockResolvedValueOnce([entry('a')])
    const { historyData, error, historySubject, loadHistory } = useHistory()
    await loadHistory('user', 'user-1001', { kind: 'user', name: 'Nisha Rao' })
    expect(historySubject.value).toEqual({ kind: 'user', name: 'Nisha Rao' })

    getHistoryByEntity.mockReturnValueOnce(new Promise(() => {}))
    void loadHistory('user', 'user-1002', { kind: 'user', name: 'Aarav Mehta' })
    expect(historyData.value).toEqual([])
    expect(error.value).toBeNull()
    expect(historySubject.value?.name).toBe('Aarav Mehta')

    void loadHistory('committee', 'c-1')
    expect(historySubject.value).toBeNull()
  })

  it('ignores a stale response that resolves after a newer request', async () => {
    let resolveFirst!: (v: HistoryEntry[]) => void
    getHistoryByEntity
      .mockReturnValueOnce(new Promise((r) => (resolveFirst = r)))
      .mockResolvedValueOnce([entry('b')])
    const { historyData, loadHistory } = useHistory()

    const first = loadHistory('user', 'user-1001')
    await loadHistory('user', 'user-1002')
    resolveFirst([entry('a')])
    await first
    expect(historyData.value).toEqual([entry('b')])
  })
})
