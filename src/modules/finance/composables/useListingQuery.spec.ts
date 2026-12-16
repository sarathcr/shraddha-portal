import { describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useListingQuery } from './useListingQuery'

const TABS = ['monthly', 'voluntary'] as const

const setup = async (url: string, tabs: readonly string[] = TABS) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/list', component: { template: '<div />' } },
      { path: '/detail', component: { template: '<div />' } },
    ],
  })
  await router.push(url)
  await router.isReady()
  const replace = vi.spyOn(router, 'replace')
  const push = vi.spyOn(router, 'push')
  let listing!: ReturnType<typeof useListingQuery<string>>
  mount(
    defineComponent({
      setup() {
        listing = useListingQuery(tabs)
        return () => null
      },
    }),
    { global: { plugins: [router] } },
  )
  await flushPromises()
  return { router, listing, replace, push }
}

describe('useListingQuery', () => {
  it('fills in the default tab and view with replace', async () => {
    const { router, listing, replace, push } = await setup('/list?committeeId=c-1')
    expect(router.currentRoute.value.query).toEqual({
      committeeId: 'c-1',
      tab: 'monthly',
      view: 'table',
    })
    expect(replace).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
    expect([listing.tab.value, listing.view.value]).toEqual(['monthly', 'table'])
  })

  it('corrects unsupported values with replace', async () => {
    const { router, replace } = await setup('/list?tab=yearly&view=grid&committeeId=c-1')
    expect(replace).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.query).toEqual({
      committeeId: 'c-1',
      tab: 'monthly',
      view: 'table',
    })
  })

  it('restores valid values without rewriting the URL', async () => {
    const { listing, replace } = await setup('/list?tab=voluntary&view=card')
    expect([listing.tab.value, listing.view.value]).toEqual(['voluntary', 'card'])
    expect(replace).not.toHaveBeenCalled()
  })

  it('switching tabs keeps the committee and view as a new history entry', async () => {
    const { router, listing, push } = await setup('/list?committeeId=c-2025&tab=monthly&view=card')
    await listing.setTab('voluntary')
    expect(push).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.query).toEqual({
      committeeId: 'c-2025',
      tab: 'voluntary',
      view: 'card',
    })
    await listing.setTab('voluntary')
    expect(push).toHaveBeenCalledTimes(1)
  })

  it('switching the view keeps the committee and tab', async () => {
    const { router, listing } = await setup('/list?committeeId=c-1&tab=voluntary&view=table')
    await listing.setView('card')
    expect(router.currentRoute.value.query).toEqual({
      committeeId: 'c-1',
      tab: 'voluntary',
      view: 'card',
    })
    await listing.setView('card')
    expect(listing.view.value).toBe('card')
  })

  it('follows back/forward', async () => {
    const { router, listing } = await setup('/list?tab=monthly&view=table')
    await listing.setTab('voluntary')
    router.back()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await flushPromises()
    expect(listing.tab.value).toBe('monthly')
  })

  it('manages only the view when the page has no tabs', async () => {
    const { router, listing } = await setup('/list', [])
    expect(router.currentRoute.value.query).toEqual({ view: 'table' })
    expect(listing.normalizeQuery({ tab: 'x', view: 'card' })).toEqual({ tab: 'x', view: 'card' })
  })

  it('never rewrites the URL of another page', async () => {
    const { router, replace } = await setup('/list?tab=monthly&view=table')
    replace.mockClear()
    await router.push('/detail?committeeId=c-1')
    await flushPromises()
    expect(replace).not.toHaveBeenCalled()
    expect(router.currentRoute.value.fullPath).toBe('/detail?committeeId=c-1')
  })

  it('sets, trims and clears the search with replace, keeping the rest of the query', async () => {
    const { router, listing, replace, push } = await setup('/list?tab=voluntary&view=card')
    await listing.setSearch('  relief ')
    expect(router.currentRoute.value.query).toEqual({
      tab: 'voluntary',
      view: 'card',
      search: 'relief',
    })
    expect(listing.search.value).toBe('relief')
    await listing.setSearch('relief')
    expect(replace).toHaveBeenCalledTimes(1)
    await listing.setView('table')
    expect(router.currentRoute.value.query.search).toBe('relief')
    await listing.setSearch('')
    expect(router.currentRoute.value.query).toEqual({ tab: 'voluntary', view: 'table' })
    expect(push).toHaveBeenCalledTimes(1)
  })

  it('corrects an untrimmed or empty search in the URL with replace', async () => {
    const padded = await setup('/list?tab=monthly&view=table&search=%20fund%20')
    expect(padded.router.currentRoute.value.query.search).toBe('fund')
    expect(padded.listing.search.value).toBe('fund')
    const empty = await setup('/list?tab=monthly&view=table&search=')
    expect(empty.router.currentRoute.value.query).toEqual({ tab: 'monthly', view: 'table' })
  })
})
