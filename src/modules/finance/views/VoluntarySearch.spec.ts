import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import { resetMockFundCollections } from '@/mocks/fixtures/voluntaryContribution.fixture'
import CommitteeSelect from '../components/CommitteeSelect.vue'
import { fundCollectionService } from '../services/fundCollectionService'

const { toastAdd } = vi.hoisted(() => ({ toastAdd: vi.fn() }))
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: toastAdd }) }))
vi.mock('@/shared/constants', async () => {
  const { mockApi } = await import('../test/financeMockApi')
  return { api: mockApi, committeeApi: mockApi, financeApi: mockApi, approvalApi: mockApi }
})
vi.mock('@/shared/composables/useModulePermissions', async () => {
  const { mockModulePermissions } = await import('../test/financeMockApi')
  return { useModulePermissions: mockModulePermissions }
})

const URL = '/admin/finance/fund-collection'
const ACTIVE = 'committee-2026'
const INACTIVE = 'committee-2025'

const input = (wrapper: VueWrapper) => wrapper.get<HTMLInputElement>('input#voluntary-search')
const searchFor = async (wrapper: VueWrapper, value: string) => {
  await input(wrapper).setValue(value)
  await wrapper.get('form[role="search"]').trigger('submit')
  await settle()
}
const names = (wrapper: VueWrapper) =>
  wrapper.findAll('.table-row').map((row) => row.find('.cell-name').text())
const switchTab = async (wrapper: VueWrapper, tab: string) => {
  wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', tab)
  await settle()
}

describe('Voluntary contribution search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
    resetMockFundCollections(new Date(2026, 10, 25))
  })
  afterEach(() => vi.restoreAllMocks())

  it('sits left of the toggle and Add, and filters with replace', async () => {
    const spy = vi.spyOn(fundCollectionService, 'getVoluntary')
    const { wrapper, router } = await mountFinance(`${URL}?tab=voluntary`)
    const replace = vi.spyOn(router, 'replace')
    expect(wrapper.get('[data-testid="listing-search"] input').attributes('placeholder')).toBe(
      'Search voluntary contributions',
    )
    await searchFor(wrapper, 'relief')
    expect(spy).toHaveBeenLastCalledWith(ACTIVE, 'relief')
    expect(names(wrapper)).toEqual(['Flood Relief'])
    expect(router.currentRoute.value.query).toMatchObject({ search: 'relief', tab: 'voluntary' })
    expect(replace).toHaveBeenCalled()
  })

  it('keeps the search across views, committees, the Monthly tab and round trips', async () => {
    const spy = vi.spyOn(fundCollectionService, 'getVoluntary')
    const { wrapper, router } = await mountFinance(`${URL}?tab=voluntary&search=relief`)
    expect(input(wrapper).element.value).toBe('relief')
    await wrapper.get('[data-testid="view-mode-card"]').trigger('click')
    await settle()
    expect(wrapper.findAll('[data-testid$="-title"]').map((t) => t.text())).toEqual([
      'Flood Relief',
    ])
    wrapper.findComponent(CommitteeSelect).vm.$emit('update:modelValue', INACTIVE)
    await settle()
    expect(spy).toHaveBeenLastCalledWith(INACTIVE, 'relief')
    expect(input(wrapper).element.value).toBe('relief')
    await switchTab(wrapper, 'monthly')
    await switchTab(wrapper, 'voluntary')
    expect(input(wrapper).element.value).toBe('relief')
    wrapper.findComponent(CommitteeSelect).vm.$emit('update:modelValue', ACTIVE)
    await settle()
    await wrapper.get('[data-testid="voluntary-vc-2-button"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.query).toMatchObject({ search: 'relief' })
    await wrapper.get('[data-testid="page-back"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.query).toMatchObject({
      committeeId: ACTIVE,
      tab: 'voluntary',
      view: 'card',
      search: 'relief',
    })
    expect(input(wrapper).element.value).toBe('relief')
  })

  it('does not send the search with the monthly listing or the summary', async () => {
    const monthly = vi.spyOn(fundCollectionService, 'getMonthly')
    const summary = vi.spyOn(fundCollectionService, 'getSummary')
    const { wrapper, router } = await mountFinance(`${URL}?tab=monthly&search=relief`)
    expect(monthly).toHaveBeenCalledWith(ACTIVE)
    expect(summary).toHaveBeenCalledWith(ACTIVE)
    expect(wrapper.find('input#voluntary-search').exists()).toBe(false)
    expect(wrapper.findAll('.table-row')).toHaveLength(8)
    await wrapper.findAll('.table-row')[2]!.trigger('click')
    await settle()
    expect(router.currentRoute.value.query.search).toBe('relief')
  })

  it('shows No matching voluntary contributions without Add, and Clear search', async () => {
    const spy = vi.spyOn(fundCollectionService, 'getVoluntary')
    const { wrapper, router } = await mountFinance(`${URL}?tab=voluntary&search=zzz`)
    const empty = wrapper.get('[data-testid="no-matching-voluntary"]')
    expect(empty.text()).toContain('No matching voluntary contributions')
    expect(empty.text()).not.toContain('Try a different search term.')
    expect(empty.text()).not.toContain('Add Voluntary Contribution')
    await empty
      .findAll('button')
      .find((b) => b.text() === 'Clear search')!
      .trigger('click')
    await settle()
    expect(router.currentRoute.value.query.search).toBeUndefined()
    expect(spy).toHaveBeenLastCalledWith(ACTIVE, '')
    expect(names(wrapper)).toHaveLength(3)
    expect(input(wrapper).element.value).toBe('')
  })

  it('requests the full list again when the box is cleared', async () => {
    const spy = vi.spyOn(fundCollectionService, 'getVoluntary')
    const { wrapper, router } = await mountFinance(`${URL}?tab=voluntary&search=relief`)
    await searchFor(wrapper, '')
    expect(router.currentRoute.value.query.search).toBeUndefined()
    expect(spy).toHaveBeenLastCalledWith(ACTIVE, '')
    expect(names(wrapper)).toHaveLength(3)
  })
})
