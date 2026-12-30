import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn()
vi.mock('@/shared/constants', () => ({ api: { get: (...args: unknown[]) => get(...args) } }))

import { dashboardService } from './dashboard.services'

describe('dashboardService', () => {
  beforeEach(() => get.mockReset())

  it.each([
    ['getSummary', [], '/dashboard/summary'],
    ['getFinanceTrends', [], '/dashboard/finance-trends'],
    ['getEvents', [], '/dashboard/events?limit=5'],
    ['getEvents', [3], '/dashboard/events?limit=3'],
    ['getTournaments', [], '/dashboard/tournaments'],
  ] as const)('%s calls %s', async (method, args, url) => {
    get.mockResolvedValue({ data: { succeeded: true, data: { ok: true } } })
    const result = await (dashboardService[method] as (...a: unknown[]) => Promise<unknown>)(
      ...args,
    )
    expect(get).toHaveBeenCalledWith(url)
    expect(result).toEqual({ ok: true })
  })

  it('getActivities passes the limit and removes HTML from titles and details', async () => {
    const activity = { id: '1', type: 'request', occurredAt: '2026-01-01T00:00:00Z' }
    get.mockResolvedValue({
      data: {
        succeeded: true,
        data: [{ ...activity, title: '<p>Tea <b>request</b></p>', detail: '<p>For 5</p>' }],
      },
    })
    expect(await dashboardService.getActivities(5)).toEqual([
      { ...activity, title: 'Tea request', detail: 'For 5' },
    ])
    expect(get).toHaveBeenCalledWith('/dashboard/activities?limit=5')
    await dashboardService.getActivities()
    expect(get).toHaveBeenLastCalledWith('/dashboard/activities')
  })

  it('throws when the API reports a failure', async () => {
    get.mockResolvedValue({ data: { succeeded: false, message: 'Nope', data: null } })
    await expect(dashboardService.getSummary()).rejects.toThrow('Nope')
  })
})
