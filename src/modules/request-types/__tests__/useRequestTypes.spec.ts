import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import { useRequestTypes } from '../composables/useRequestTypes'
import { requestTypeService, toErrorMessage } from '../services/requestTypeService'

vi.mock('../services/requestTypeService', async (orig) => ({
  ...(await orig<typeof import('../services/requestTypeService')>()),
  requestTypeService: { list: vi.fn() },
}))
const list = requestTypeService.list as unknown as ReturnType<typeof vi.fn>

describe('useRequestTypes', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requests the page matching the lazy event', async () => {
    list.mockResolvedValue({ items: [{ id: 1 }], totalRecords: 30 })
    const t = useRequestTypes()
    await t.onLazyLoad({ first: 20, rows: 10 })
    expect(list).toHaveBeenCalledWith({ pageNumber: 3, pageSize: 10, multiSortedColumns: [] })
    expect(t.rows.value).toHaveLength(1)
    expect(t.totalRecords.value).toBe(30)
  })
  it('sends the sort column and direction', async () => {
    list.mockResolvedValue({ items: [], totalRecords: 0 })
    const t = useRequestTypes()
    await t.onLazyLoad({ first: 0, rows: 10, sortField: 'name', sortOrder: -1 })
    expect(list).toHaveBeenCalledWith({
      pageNumber: 1,
      pageSize: 10,
      multiSortedColumns: [{ active: 'name', direction: 'desc' }],
    })
  })
  it('exposes the backend message on failure', async () => {
    list.mockRejectedValue(new Error('server down'))
    const t = useRequestTypes()
    await t.reload()
    expect(t.loadError.value).toBe('server down')
    expect(t.rows.value).toEqual([])
    expect(t.loading.value).toBe(false)
  })
})

describe('toErrorMessage', () => {
  it('prefers errors[0], then message, then fallback', () => {
    const mk = (data: unknown) => Object.assign(new axios.AxiosError('x'), { response: { data } })
    expect(toErrorMessage(mk({ errors: ['dup'], message: 'm' }), 'f')).toBe('dup')
    expect(toErrorMessage(mk({ message: 'm' }), 'f')).toBe('m')
    expect(toErrorMessage(mk({}), 'f')).toBe('f')
    expect(toErrorMessage('weird', 'f')).toBe('f')
  })
})
