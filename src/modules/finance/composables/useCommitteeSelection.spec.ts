import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { useCommitteeSelection } from './useCommitteeSelection'
import { financeCommitteeService } from '../services/financeCommitteeService'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

const { toastAdd } = vi.hoisted(() => ({ toastAdd: vi.fn() }))
vi.mock('@/shared/composables/useAppToast', () => ({ useAppToast: () => ({ add: toastAdd }) }))
vi.mock('../services/financeCommitteeService', () => ({
  financeCommitteeService: { listCommittees: vi.fn() },
}))

const committee = (year: string, isActive = false): FundCollectionCommitteeDto => ({
  id: `c-${year}`,
  year,
  startDate: `${year}-01-01`,
  endDate: `${year}-12-31`,
  isActive,
})
const c2026 = committee('2026', true)
const c2025 = committee('2025')
const c2024 = committee('2024')

type Selection = ReturnType<typeof useCommitteeSelection>

const setup = async (
  url: string,
  list: FundCollectionCommitteeDto[] | Error,
  options: Parameters<typeof useCommitteeSelection>[0] = {},
) => {
  if (list instanceof Error)
    vi.mocked(financeCommitteeService.listCommittees).mockRejectedValue(list)
  else vi.mocked(financeCommitteeService.listCommittees).mockResolvedValue(list)
  const router: Router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/fc', component: { template: '<div />' } },
      { path: '/other', component: { template: '<div />' } },
    ],
  })
  await router.push(url)
  await router.isReady()
  const replace = vi.spyOn(router, 'replace')
  const push = vi.spyOn(router, 'push')
  let selection!: Selection
  const Host = defineComponent({
    setup() {
      selection = useCommitteeSelection(options)
      return () => null
    },
  })
  mount(Host, { global: { plugins: [router] } })
  await selection.load()
  await flushPromises()
  return { router, selection, replace, push }
}

describe('useCommitteeSelection', () => {
  beforeEach(() => vi.clearAllMocks())

  it('defaults to the Active committee with replace', async () => {
    const { router, selection, replace, push } = await setup('/fc', [c2026, c2025, c2024])
    expect(selection.selectedCommittee.value).toEqual(c2026)
    expect(selection.selectedCommitteeId.value).toBe('c-2026')
    expect(router.currentRoute.value.query.committeeId).toBe('c-2026')
    expect(replace).toHaveBeenCalledWith({ path: '/fc', query: { committeeId: 'c-2026' } })
    expect(push).not.toHaveBeenCalled()
    expect(toastAdd).not.toHaveBeenCalled()
  })

  it('selects the newest committee when none is Active', async () => {
    const { selection } = await setup('/fc', [c2025, c2024])
    expect(selection.selectedCommittee.value).toEqual(c2025)
  })

  it('restores the committee from the query without rewriting the URL', async () => {
    const { selection, replace } = await setup('/fc?committeeId=c-2024', [c2026, c2025, c2024])
    expect(selection.selectedCommittee.value).toEqual(c2024)
    expect(replace).not.toHaveBeenCalled()
  })

  it('corrects an unknown committee id with replace and an info toast', async () => {
    const { router, selection, replace } = await setup('/fc?committeeId=gone&tab=x', [c2026, c2025])
    expect(selection.selectedCommittee.value).toEqual(c2026)
    expect(replace).toHaveBeenCalledWith({
      path: '/fc',
      query: { committeeId: 'c-2026', tab: 'x' },
    })
    expect(router.currentRoute.value.query).toEqual({ committeeId: 'c-2026', tab: 'x' })
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'info',
        detail: 'The requested committee was not found. Showing 2026.',
      }),
    )
  })

  it('keeps an empty selection when no committees exist', async () => {
    const { selection, replace } = await setup('/fc', [])
    expect(selection.committees.value).toEqual([])
    expect(selection.selectedCommittee.value).toBeNull()
    expect(selection.loaded.value).toBe(true)
    expect(selection.error.value).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('exposes the error and recovers on retry', async () => {
    const { selection } = await setup('/fc', new Error('Network down'))
    expect(selection.error.value).toBe('Network down')
    expect(selection.selectedCommittee.value).toBeNull()
    vi.mocked(financeCommitteeService.listCommittees).mockRejectedValueOnce('x')
    await selection.retry()
    expect(selection.error.value).toBe('Failed to load committees.')
    vi.mocked(financeCommitteeService.listCommittees).mockResolvedValueOnce([c2026])
    await selection.retry()
    await flushPromises()
    expect(selection.error.value).toBeNull()
    expect(selection.selectedCommittee.value).toEqual(c2026)
  })

  it('pushes a history entry when the user changes the committee', async () => {
    const { router, selection, push } = await setup('/fc', [c2026, c2025])
    await selection.selectCommittee('c-2025')
    expect(push).toHaveBeenCalledWith({ path: '/fc', query: { committeeId: 'c-2025' } })
    expect(selection.selectedCommittee.value).toEqual(c2025)
    expect(router.currentRoute.value.query.committeeId).toBe('c-2025')
    await selection.selectCommittee('c-2025')
    await selection.selectCommittee(null)
    expect(push).toHaveBeenCalledTimes(1)
  })

  it('follows browser back/forward between committees', async () => {
    const { router, selection } = await setup('/fc', [c2026, c2025])
    await selection.selectCommittee('c-2025')
    router.back()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await flushPromises()
    expect(selection.selectedCommittee.value).toEqual(c2026)
  })

  it('re-resolves when navigation drops the committee id', async () => {
    const { router, selection, replace } = await setup('/fc', [c2026, c2025])
    replace.mockClear()
    await router.push('/fc')
    await nextTick()
    await flushPromises()
    expect(replace).toHaveBeenCalledWith({ path: '/fc', query: { committeeId: 'c-2026' } })
    expect(selection.selectedCommittee.value).toEqual(c2026)
  })

  it('applies the normalize hook so one replace writes tab and view too', async () => {
    const normalizeQuery = (query: Record<string, unknown>) => ({ tab: 'monthly', ...query })
    const { router, replace } = await setup('/fc', [c2026], {
      normalizeQuery: normalizeQuery as never,
    })
    expect(replace).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.query).toEqual({ tab: 'monthly', committeeId: 'c-2026' })
  })

  it('keeps the rest of the query when the user changes the committee', async () => {
    const { router, selection } = await setup('/fc?tab=voluntary&view=card', [c2026, c2025])
    await selection.selectCommittee('c-2025')
    expect(router.currentRoute.value.query).toEqual({
      tab: 'voluntary',
      view: 'card',
      committeeId: 'c-2025',
    })
  })

  it('never rewrites the URL of another page', async () => {
    const { router, replace } = await setup('/fc', [c2026])
    replace.mockClear()
    await router.push('/other')
    await flushPromises()
    expect(replace).not.toHaveBeenCalled()
    expect(router.currentRoute.value.fullPath).toBe('/other')
  })
})
