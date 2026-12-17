import { beforeEach, describe, expect, it, vi } from 'vitest'
import { financeApi } from '@/shared/constants'
import { fundCollectionService } from './fundCollectionService'

vi.mock('@/shared/constants', () => ({
  financeApi: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

describe('fundCollectionService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(financeApi.get).mockResolvedValue({ data: 'ok' })
    vi.mocked(financeApi.post).mockResolvedValue({ data: 'ok' })
    vi.mocked(financeApi.put).mockResolvedValue({ data: 'ok' })
  })

  it('builds the committee query for listings and month details', async () => {
    await fundCollectionService.getMonthly('c 1')
    await fundCollectionService.getMonthlyDetail('2026-03', 'c-1')
    await fundCollectionService.getVoluntary('c-1')
    await fundCollectionService.getVoluntary('c-1', ' flood relief ')
    await expect(fundCollectionService.getVoluntaryDetail('vc/1')).resolves.toBe('ok')
    expect(vi.mocked(financeApi.get).mock.calls.map(([url]) => url)).toEqual([
      '/monthly?committeeId=c%201',
      '/monthly/2026-03?committeeId=c-1',
      '/voluntary?committeeId=c-1',
      '/voluntary?committeeId=c-1&search=flood%20relief',
      '/voluntary/vc%2F1',
    ])
  })

  it('posts voluntary create, and edits or deletes a voluntary contribution', async () => {
    const voluntary = { committeeId: 'c-1', name: 'Medical Aid', description: '' }
    await expect(fundCollectionService.createVoluntary(voluntary)).resolves.toBe('ok')
    await expect(fundCollectionService.updateVoluntary('vc/1', voluntary)).resolves.toBe('ok')
    await fundCollectionService.deleteVoluntary('vc/1')
    expect(vi.mocked(financeApi.post).mock.calls).toEqual([['/voluntary', voluntary]])
    expect('generate' in fundCollectionService).toBe(false)
    expect(financeApi.put).toHaveBeenCalledWith('/voluntary/vc%2F1', voluntary)
    expect(financeApi.delete).toHaveBeenCalledWith('/voluntary/vc%2F1')
  })

  it('builds member amount paths for months and voluntary contributions', async () => {
    const payload = { committeeId: 'c-1', amount: 500, paidOn: '2026-03-10' }
    const month = { kind: 'monthly' as const, key: '2026-03', fundGroupId: 'fg-1', memberId: 'u 1' }
    await expect(fundCollectionService.setMemberAmount(month, payload)).resolves.toBe('ok')
    await fundCollectionService.deleteMemberAmount(
      { ...month, kind: 'voluntary', key: 'vc-1' },
      'c-1',
    )
    expect(financeApi.put).toHaveBeenCalledWith(
      '/monthly/2026-03/fund-groups/fg-1/members/u%201',
      payload,
    )
    expect(financeApi.delete).toHaveBeenCalledWith(
      '/voluntary/vc-1/fund-groups/fg-1/members/u%201?committeeId=c-1',
    )
  })

  it('puts mark-not-paid for months and voluntary contributions', async () => {
    const payload = { committeeId: 'c-1', comment: 'Opted out' }
    const month = { kind: 'monthly' as const, key: '2026-03', fundGroupId: 'fg-1', memberId: 'u1' }
    await fundCollectionService.markMemberNotPaid(month, payload)
    await fundCollectionService.markMemberNotPaid(
      { ...month, kind: 'voluntary', key: 'vc-1' },
      payload,
    )
    expect(financeApi.put).toHaveBeenCalledWith(
      '/monthly/2026-03/fund-groups/fg-1/members/u1/mark-not-paid',
      payload,
    )
    expect(financeApi.put).toHaveBeenCalledWith(
      '/voluntary/vc-1/fund-groups/fg-1/members/u1/mark-not-paid',
      payload,
    )
  })

  it('posts a transfer as multipart form data', async () => {
    const screenshot = new File(['x'], 'upi receipt.png', { type: 'image/png' })
    const target = { kind: 'voluntary' as const, key: 'vc 1', fundGroupId: 'fg-1' }
    await expect(
      fundCollectionService.createTransfer(target, {
        committeeId: 'c-1',
        amount: 250.5,
        screenshot,
      }),
    ).resolves.toBe('ok')
    const [url, body, config] = vi.mocked(financeApi.post).mock.calls[0]!
    expect(url).toBe('/voluntary/vc%201/fund-groups/fg-1/transfers')
    const form = body as FormData
    expect(form.get('committeeId')).toBe('c-1')
    expect(form.get('amount')).toBe('250.5')
    expect((form.get('screenshot') as File).name).toBe('upi receipt.png')
    expect(config).toEqual({ headers: { 'Content-Type': 'multipart/form-data' } })
  })

  it('reads and saves the collection settings', async () => {
    const payload = { committeeId: 'c-1', monthlyAmountPerMember: 500 }
    await expect(fundCollectionService.getSettings('c 1')).resolves.toBe('ok')
    await expect(fundCollectionService.getSummary('c 1')).resolves.toBe('ok')
    expect(financeApi.get).toHaveBeenCalledWith('/summary?committeeId=c%201')
    await expect(fundCollectionService.saveSettings(payload)).resolves.toBe('ok')
    expect(financeApi.get).toHaveBeenCalledWith('/settings?committeeId=c%201')
    expect(financeApi.put).toHaveBeenCalledWith('/settings', payload)
  })
})
