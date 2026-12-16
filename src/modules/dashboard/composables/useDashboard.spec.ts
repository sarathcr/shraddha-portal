import { describe, it, expect, vi, beforeEach } from 'vitest'

const dash = vi.hoisted(() => ({
  getSummary: vi.fn(),
  getFinanceTrends: vi.fn(),
  getEvents: vi.fn(),
  getActivities: vi.fn(),
  getTournaments: vi.fn(),
}))
vi.mock('../services/dashboard.services', () => ({ dashboardService: dash }))

import { useDashboard } from './useDashboard'

const ALL = ['summary', 'finance', 'events', 'activities', 'tournaments'] as const

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCK_API', 'true')
  Object.values(dash).forEach((fn) => fn.mockReset())
  dash.getSummary.mockResolvedValue({ totalEvents: 1 })
  dash.getFinanceTrends.mockResolvedValue({ months: [{ month: '2026-01' }] })
  dash.getEvents.mockResolvedValue([{ id: '1' }])
  dash.getActivities.mockResolvedValue([])
  dash.getTournaments.mockResolvedValue([{ id: 't' }])
})

describe('useDashboard', () => {
  it('starts every widget loading', () => {
    const { widgets } = useDashboard()
    ALL.forEach((key) => expect(widgets[key].status).toBe('loading'))
  })

  it('loads widgets, marking empty ones', async () => {
    const { widgets, loadAll } = useDashboard()
    await loadAll([...ALL])
    expect(widgets.summary.status).toBe('ready')
    expect(widgets.events.data).toEqual([{ id: '1' }])
    expect(widgets.activities.status).toBe('empty')
  })

  it('marks an empty finance trend as empty', async () => {
    dash.getFinanceTrends.mockResolvedValue({ months: [] })
    const { widgets, loadAll } = useDashboard()
    await loadAll(['finance'])
    expect(widgets.finance.status).toBe('empty')
  })

  it('one failing endpoint leaves the other widgets ready', async () => {
    dash.getEvents.mockRejectedValue(new Error('Server down'))
    const { widgets, loadAll } = useDashboard()
    await loadAll([...ALL])
    expect(widgets.events.status).toBe('error')
    expect(widgets.events.error).toBe('Server down')
    expect(widgets.summary.status).toBe('ready')
    expect(widgets.finance.status).toBe('ready')
  })

  it('uses a generic message for non-Error rejections', async () => {
    dash.getEvents.mockRejectedValue('x')
    const { widgets, loadAll } = useDashboard()
    await loadAll(['events'])
    expect(widgets.events.error).toBe('Something went wrong.')
  })

  it('does not request widgets that are not listed', async () => {
    const { loadAll } = useDashboard()
    await loadAll(['summary'])
    expect(dash.getEvents).not.toHaveBeenCalled()
    expect(dash.getTournaments).not.toHaveBeenCalled()
  })

  it('retry reloads only that widget', async () => {
    dash.getEvents.mockRejectedValueOnce(new Error('x'))
    const { widgets, loadAll, retry } = useDashboard()
    await loadAll([...ALL])
    dash.getSummary.mockClear()
    const pending = retry('events')
    expect(widgets.events.status).toBe('loading')
    await pending
    expect(widgets.events.status).toBe('ready')
    expect(dash.getEvents).toHaveBeenCalledTimes(2)
    expect(dash.getSummary).not.toHaveBeenCalled()
  })

  it('only requests the all endpoints except tournaments outside mock mode', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false')
    const { widgets, loadAll } = useDashboard()
    await loadAll([...ALL])

    expect(dash.getEvents).toHaveBeenCalledTimes(1)
    expect(dash.getActivities).toHaveBeenCalledTimes(1)
    expect(dash.getActivities).toHaveBeenCalledWith(5)
    expect(dash.getFinanceTrends).toHaveBeenCalledTimes(1)
    expect(dash.getSummary).toHaveBeenCalledTimes(1)
    expect(dash.getTournaments).not.toHaveBeenCalled()
    expect(widgets.tournaments.status).toBe('empty')
  })
})
