import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCommittee } from '@/modules/committee/services/committee.services'
import { financeCommitteeService } from './financeCommitteeService'

vi.mock('@/modules/committee/services/committee.services', () => ({ getCommittee: vi.fn() }))

const committee = (id: string, year: string, startDate: string | null, isActive = false) => ({
  id,
  year,
  startDate,
  endDate: undefined,
  isActive,
  coreMembers: [],
  executiveMembers: [],
})

const response = (data: unknown[], succeeded = true, message = '') => ({
  succeeded,
  message,
  data,
  errors: null,
  pageNumber: 1,
  pageSize: -1,
  totalPages: 1,
  totalRecords: data.length,
})

describe('financeCommitteeService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requests every committee and maps them newest first', async () => {
    vi.mocked(getCommittee).mockResolvedValueOnce(
      response([
        committee('c24', '2024', '2024-01-01'),
        committee('c26b', '2026', '2026-01-01'),
        committee('c26a', '2026', '2026-06-01', true),
        committee('c25', '2025', null),
      ]) as never,
    )
    const result = await financeCommitteeService.listCommittees()
    expect(getCommittee).toHaveBeenCalledWith(1, -1, [{ active: 'year', direction: 'desc' }])
    expect(result.map((c) => c.id)).toEqual(['c26a', 'c26b', 'c25', 'c24'])
    expect(result[0]).toEqual({
      id: 'c26a',
      year: '2026',
      startDate: '2026-06-01',
      endDate: null,
      isActive: true,
    })
  })

  it('treats missing data as an empty list', async () => {
    vi.mocked(getCommittee).mockResolvedValueOnce({ ...response([]), data: null } as never)
    await expect(financeCommitteeService.listCommittees()).resolves.toEqual([])
  })

  it('throws the response message when the request failed', async () => {
    vi.mocked(getCommittee).mockResolvedValueOnce(response([], false, 'Network down') as never)
    await expect(financeCommitteeService.listCommittees()).rejects.toThrow('Network down')
    vi.mocked(getCommittee).mockResolvedValueOnce(response([], false) as never)
    await expect(financeCommitteeService.listCommittees()).rejects.toThrow(
      'Failed to fetch committees',
    )
  })
})
