import { beforeEach, describe, expect, it, vi } from 'vitest'
import { approvalApi } from '@/shared/constants'
import { requestTypeService } from '../services/requestTypeService'

vi.mock('@/shared/constants', () => ({
  approvalApi: { post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const mocked = approvalApi as unknown as Record<'post' | 'put' | 'delete', ReturnType<typeof vi.fn>>
const payload = {
  name: 'A1',
  description: null,
  requiresEventLogistics: true,
  isActive: true,
}

describe('requestTypeService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists with the backend pagination contract', async () => {
    mocked.post.mockResolvedValue({
      data: { succeeded: true, data: [{ id: 1 }], totalRecords: 7, pageNumber: 2, pageSize: 5 },
    })
    const page = await requestTypeService.list({ pageNumber: 2, pageSize: 5 })
    expect(mocked.post).toHaveBeenCalledWith('/request-types/pagination', {
      pagination: { pageNumber: 2, pageSize: 5 },
      multiSortedColumns: [],
      filterMap: {},
    })
    expect(page.totalRecords).toBe(7)
  })

  it('creates, updates, deletes and sets status with backend messages', async () => {
    mocked.post.mockResolvedValue({ data: { succeeded: true, message: 'made' } })
    mocked.put.mockResolvedValue({ data: { succeeded: true, message: 'saved' } })
    mocked.delete.mockResolvedValue({ data: { succeeded: true, message: 'gone' } })
    expect((await requestTypeService.create(payload)).message).toBe('made')
    expect(mocked.post).toHaveBeenLastCalledWith('/request-types', payload)
    expect((await requestTypeService.update(3, payload)).message).toBe('saved')
    expect(mocked.put).toHaveBeenLastCalledWith('/request-types/3', payload)
    expect((await requestTypeService.remove(3)).message).toBe('gone')
    await requestTypeService.updateStatus(3, false)
    expect(mocked.put).toHaveBeenLastCalledWith('/request-types/3/status', {
      isActive: false,
    })
  })

  it('throws the backend message when succeeded is false', async () => {
    mocked.delete.mockResolvedValue({
      data: { succeeded: false, message: 'm', errors: ['In use by requests'] },
    })
    await expect(requestTypeService.remove(1)).rejects.toThrow('In use by requests')
  })

  it('uses a fallback when the call itself fails', async () => {
    mocked.post.mockRejectedValue(new Error('boom'))
    await expect(requestTypeService.create(payload)).rejects.toThrow('boom')
  })
})
