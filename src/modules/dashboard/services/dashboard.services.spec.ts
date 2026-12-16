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
    ['getActivities', [], '/dashboard/activities?limit=10'],
    ['getActivities', [5], '/dashboard/activities?limit=5'],
    ['getTournaments', [], '/dashboard/tournaments'],
  ] as const)('%s calls %s', async (method, args, url) => {
    get.mockResolvedValue({ data: { succeeded: true, data: { ok: true } } })
    const result = await (dashboardService[method] as (...a: unknown[]) => Promise<unknown>)(
      ...args,
    )
    expect(get).toHaveBeenCalledWith(url)
    expect(result).toEqual({ ok: true })
  })

  it('throws when the API reports a failure', async () => {
    get.mockResolvedValue({ data: { succeeded: false, message: 'Nope', data: null } })
    await expect(dashboardService.getSummary()).rejects.toThrow('Nope')
  })
})
