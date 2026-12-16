import { beforeEach, describe, expect, it, vi } from 'vitest'
import { financeApi } from '@/shared/constants'
import { fundGroupService } from './fundGroupService'

vi.mock('@/shared/constants', () => ({
  financeApi: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const payload = { name: 'Sports Fund', description: '', selectedUsers: ['u1'], coordinatorId: 'u1' }

describe('fundGroupService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads users, the global list and one group', async () => {
    vi.mocked(financeApi.get).mockResolvedValue({ data: 'ok' })
    await expect(fundGroupService.getUsers()).resolves.toBe('ok')
    await expect(fundGroupService.getFundGroups()).resolves.toBe('ok')
    await fundGroupService.getFundGroups('  asha nair ')
    await expect(fundGroupService.getFundGroup('fg/1')).resolves.toBe('ok')
    expect(vi.mocked(financeApi.get).mock.calls.map(([url]) => url)).toEqual([
      '/users',
      '/',
      '/?search=asha%20nair',
      '/fg%2F1',
    ])
  })

  it('creates, updates and deletes', async () => {
    vi.mocked(financeApi.post).mockResolvedValue({ data: { id: 'fg-9' } })
    vi.mocked(financeApi.put).mockResolvedValue({ data: { id: 'fg-1' } })
    await expect(fundGroupService.createFundGroup(payload)).resolves.toEqual({ id: 'fg-9' })
    await expect(fundGroupService.updateFundGroup('fg-1', payload)).resolves.toEqual({
      id: 'fg-1',
    })
    await fundGroupService.deleteFundGroup('fg-1')
    expect(financeApi.post).toHaveBeenCalledWith('/', payload)
    expect(financeApi.put).toHaveBeenCalledWith('/fg-1', payload)
    expect(financeApi.delete).toHaveBeenCalledWith('/fg-1')
  })
})
