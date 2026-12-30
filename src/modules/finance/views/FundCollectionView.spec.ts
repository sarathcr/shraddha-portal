import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { buttonsBy, financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import { mockCommittees } from '@/mocks/fixtures/committee.fixture'
import { resetMockFundCollections } from '@/mocks/fixtures/voluntaryContribution.fixture'
import CommitteeSelect from '../components/CommitteeSelect.vue'
import VoluntaryContributionForm from '../components/VoluntaryContributionForm.vue'
import { financeCommitteeService } from '../services/financeCommitteeService'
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
const TODAY = new Date(2026, 10, 25)

const rows = (wrapper: VueWrapper) => wrapper.findAll('.table-row')
const switchTab = async (wrapper: VueWrapper, tab: string) => {
  wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', tab)
  await settle()
}

describe('FundCollectionView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
    resetMockFundCollections(TODAY)
  })
  afterEach(() => {
    mockCommittees.forEach((c) => (c.isActive = c.id === ACTIVE))
    vi.restoreAllMocks()
  })

  it('defaults to the Active committee, Monthly tab and Table View with replace', async () => {
    const { wrapper, router } = await mountFinance(URL)
    expect(router.currentRoute.value.query).toEqual({
      committeeId: ACTIVE,
      tab: 'monthly',
      view: 'table',
    })
    const select = wrapper.findComponent(CommitteeSelect)
    expect(select.props('modelValue')).toBe(ACTIVE)
    expect(select.props('committees').map((c: { id: string }) => c.id)).toEqual([
      'committee-2027',
      'committee-2026',
      'committee-2025',
      'committee-2024',
      'committee-2023',
    ])
    expect(rows(wrapper).map((r) => r.find('.cell-monthLabel').text())).toEqual([
      'November 2026',
      'October 2026',
      'September 2026',
      'August 2026',
      'July 2026',
      'June 2026',
      'May 2026',
      'April 2026',
    ])
    expect(
      wrapper
        .findAll('.table-row')[0]!
        .findAll('span[class^="cell-"]')
        .map((c) => c.classes()[0]),
    ).toEqual([
      'cell-monthLabel',
      'cell-collectedAmount',
      'cell-pendingGroups',
      'cell-status',
      'cell-actions',
    ])
    const cells = (index: number) =>
      ['collectedAmount', 'status'].map((key) => rows(wrapper)[index]!.find(`.cell-${key}`).text())
    const pending = (index: number) => rows(wrapper)[index]!.find('.cell-pendingGroups')
    // Months are generated automatically, so the current month is already listed with its groups
    expect(cells(0)).toEqual(['₹0', 'Not collected'])
    expect(pending(0).find('[data-tone]').text()).toBe('Annual Fund')
    expect(cells(1)).toEqual(['₹0', 'Not collected'])
    expect(pending(1).find('[data-tone]').text()).toBe('Annual Fund')
    expect(pending(1).get('[data-testid="pending-more-2026-10"]').attributes('aria-label')).toBe(
      'Show all 3 pending groups: Annual Fund, Emergency Relief, Youth Wing',
    )
    expect(cells(2)).toEqual(['₹2,000', 'In progress'])
    expect(pending(2).text()).toBe('Annual Fund')
    expect(pending(2).find('[data-testid^="pending-more-"]').exists()).toBe(false)
    // August: Youth Wing has a member marked as paid, so collected is ₹2,000 and nothing is pending
    expect(cells(3)).toEqual(['₹2,000', 'Completed'])
    expect(pending(3).text()).toBe('None')
    expect(wrapper.find('h1').text()).toBe('Fund Collections')
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').exists()).toBe(false)
  })

  it('is read-only with the notice for an Inactive committee', async () => {
    const { wrapper } = await mountFinance(`${URL}?committeeId=${INACTIVE}`)
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').text()).toBe(
      'Committee 2025-2026 is inactive. Its contributions are view-only.',
    )
    expect(rows(wrapper)).toHaveLength(12)
    await switchTab(wrapper, 'voluntary')
    expect(rows(wrapper).map((r) => r.find('.cell-name').text())).toEqual([
      'Diwali Celebration',
      'Medical Camp',
    ])
    expect(wrapper.find('[data-testid="create-voluntary"]').exists()).toBe(false)
    expect(buttonsBy(rows(wrapper)[0]!, 'data-action')).toEqual(['View', 'History'])
  })

  it('switching tabs keeps the committee and view', async () => {
    const { wrapper, router } = await mountFinance(
      `${URL}?committeeId=${INACTIVE}&tab=monthly&view=card`,
    )
    expect(wrapper.find('[data-testid="monthly-cards"]').exists()).toBe(true)
    await switchTab(wrapper, 'voluntary')
    expect(router.currentRoute.value.query).toEqual({
      committeeId: INACTIVE,
      tab: 'voluntary',
      view: 'card',
    })
    expect(wrapper.find('[data-testid="voluntary-cards"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="voluntary-vc-3-title"]').text()).toBe('Diwali Celebration')
  })

  it('changing the committee pushes a history entry and keeps tab and view', async () => {
    const { wrapper, router } = await mountFinance(`${URL}?tab=voluntary&view=table`)
    wrapper.findComponent(CommitteeSelect).vm.$emit('update:modelValue', INACTIVE)
    await settle()
    expect(router.currentRoute.value.query).toEqual({
      committeeId: INACTIVE,
      tab: 'voluntary',
      view: 'table',
    })
    expect(rows(wrapper)[0]!.find('.cell-name').text()).toBe('Diwali Celebration')
    router.back()
    await settle()
    expect(router.currentRoute.value.query.committeeId).toBe(ACTIVE)
    expect(rows(wrapper)[0]!.find('.cell-name').text()).toBe('Temple Renovation')
  })

  it('round trip to month details keeps committee, tab and view', async () => {
    const { wrapper, router } = await mountFinance(
      `${URL}?committeeId=${INACTIVE}&tab=monthly&view=card`,
    )
    await wrapper.find('[data-testid="month-2026-03-button"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe(
      `${URL}/monthly/2026-03?committeeId=${INACTIVE}&view=card`,
    )
    await wrapper.find('[data-testid="page-back"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.query).toEqual({
      committeeId: INACTIVE,
      tab: 'monthly',
      view: 'card',
    })
    expect(wrapper.findComponent(CommitteeSelect).props('modelValue')).toBe(INACTIVE)
  })

  it('opens a month from a table row', async () => {
    const { wrapper, router } = await mountFinance(URL)
    await rows(wrapper)[1]!.trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe(
      `${URL}/monthly/2026-10?committeeId=${ACTIVE}&view=table`,
    )
  })

  it('corrects an unknown tab or view with replace', async () => {
    const { router } = await mountFinance(`${URL}?committeeId=${ACTIVE}&tab=yearly&view=grid`)
    expect(router.currentRoute.value.query).toEqual({
      committeeId: ACTIVE,
      tab: 'monthly',
      view: 'table',
    })
  })

  it('shows the not-started empty state before the committee period', async () => {
    resetMockFundCollections(new Date(2026, 1, 1))
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.text()).toContain('No records found')
    expect(wrapper.text()).not.toContain('Monthly contributions start on Apr 1, 2026.')
  })

  it('shows No committees found without tabs or listing requests', async () => {
    vi.spyOn(financeCommitteeService, 'listCommittees').mockResolvedValue([])
    const { fundCollectionService } = await import('../services/fundCollectionService')
    const monthly = vi.spyOn(fundCollectionService, 'getMonthly')
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.get('[data-testid="no-committee"] [data-testid="no-data"]').text()).toBe(
      'No records found',
    )
    expect(wrapper.get('[data-testid="committee-required-note"]').text()).toBe(
      'A committee is required to manage fund collections.',
    )
    expect(wrapper.find('[data-testid="collection-tabs"]').exists()).toBe(false)
    expect(monthly).not.toHaveBeenCalled()
  })

  it('shows the committee error without Retry in place of the tabs', async () => {
    vi.spyOn(financeCommitteeService, 'listCommittees').mockRejectedValueOnce(
      new Error('Network down'),
    )
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.find('[data-testid="committee-error"]').text()).toContain('Network down')
    expect(wrapper.find('[data-testid="collection-tabs"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="committee-error"] button').exists()).toBe(false)
  })

  it.each([
    ['monthly', 'getMonthly'],
    ['voluntary', 'getVoluntary'],
  ] as const)('shows the %s listing error without Retry', async (tab, method) => {
    const { fundCollectionService } = await import('../services/fundCollectionService')
    vi.spyOn(fundCollectionService, method).mockRejectedValueOnce(new Error('Down'))
    const { wrapper } = await mountFinance(`${URL}?tab=${tab}`)
    const error = wrapper.get(`[data-testid="${tab}-error"]`)
    expect(error.text()).toContain('Down')
    expect(error.find('button').exists()).toBe(false)
  })

  it('creates a voluntary contribution for the Active committee', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    await wrapper.find('[data-testid="create-voluntary"]').trigger('click')
    wrapper.findComponent(VoluntaryContributionForm).vm.$emit('submit', {
      name: 'Medical Aid',
      description: 'Hospital support',
    })
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Voluntary contribution created.' }),
    )
    expect(rows(wrapper)[0]!.find('.cell-name').text()).toBe('Medical Aid')
    expect(rows(wrapper)[0]!.find('.cell-status').text()).toBe('Not collected')
    expect(wrapper.findComponent(VoluntaryContributionForm).exists()).toBe(false)
  })

  it('shows a duplicate name under Name', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    await wrapper.find('[data-testid="create-voluntary"]').trigger('click')
    wrapper.findComponent(VoluntaryContributionForm).vm.$emit('submit', {
      name: 'Flood Relief',
      description: '',
    })
    await settle()
    expect(wrapper.text()).toContain(
      'A voluntary contribution with this name already exists in this committee.',
    )
  })

  it('puts the committee selector in the header and the summary above the tabs', async () => {
    const spy = vi.spyOn(fundCollectionService, 'getSummary')
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.get('.page-actions').find('[data-testid="committee-select"]').exists()).toBe(
      true,
    )
    expect(wrapper.get('[data-testid="summary-total"]').text()).toContain(
      'transferred to treasurer',
    )
    const html = wrapper.html()
    expect(html.indexOf('data-testid="committee-summary"')).toBeLessThan(
      html.indexOf('data-testid="collection-tabs"'),
    )
    await switchTab(wrapper, 'voluntary')
    await wrapper.get('[data-testid="view-mode-card"]').trigger('click')
    await settle()
    expect(spy).toHaveBeenCalledTimes(1)
    wrapper.findComponent(CommitteeSelect).vm.$emit('update:modelValue', INACTIVE)
    await settle()
    expect(spy).toHaveBeenLastCalledWith(INACTIVE)
  })

  it('puts the toggle before Add Voluntary Contribution, and alone on the Monthly tab', async () => {
    const order = (wrapper: VueWrapper) =>
      wrapper
        .get('[data-testid="listing-actions"]')
        .findAll('[data-testid]')
        .map((el) => el.attributes('data-testid'))
        .filter((id) => id === 'create-voluntary' || id === 'view-mode-table')
    const voluntary = await mountFinance(`${URL}?tab=voluntary`)
    expect(order(voluntary.wrapper)).toEqual(['view-mode-table', 'create-voluntary'])
    expect(voluntary.wrapper.findAll('[data-testid="view-mode-table"]')).toHaveLength(1)
    const monthly = await mountFinance(URL)
    expect(order(monthly.wrapper)).toEqual(['view-mode-table'])
    await monthly.wrapper.get('[data-testid="view-mode-card"]').trigger('click')
    await settle()
    expect(monthly.router.currentRoute.value.query.view).toBe('card')
    financePerms.create = false
    const withoutAdd = await mountFinance(`${URL}?tab=voluntary`)
    expect(order(withoutAdd.wrapper)).toEqual(['view-mode-table'])
  })

  it('hides Create without Finance create permission', async () => {
    financePerms.create = false
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    expect(wrapper.find('[data-testid="create-voluntary"]').exists()).toBe(false)
  })

  it('shows the voluntary empty state, with Create only when allowed', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary&committeeId=committee-2024`)
    expect(wrapper.text()).toContain('No records found')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Add Voluntary Contribution')).toBe(
      false,
    )
  })

  it('reloads into read-only after a 409 when the committee was deactivated', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    mockCommittees.find((c) => c.id === ACTIVE)!.isActive = false
    await wrapper.find('[data-testid="create-voluntary"]').trigger('click')
    wrapper.findComponent(VoluntaryContributionForm).vm.$emit('submit', {
      name: 'Medical Aid',
      description: '',
    })
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'Committee 2026-2027 is inactive. Contributions cannot be changed.',
      }),
    )
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="create-voluntary"]').exists()).toBe(false)
  })

  it('lists voluntary columns with status and the full action menu', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    const first = rows(wrapper)[0]!
    expect(
      ['name', 'description', 'createdOn', 'collectedAmount', 'status'].map((key) =>
        first.find(`.cell-${key}`).text(),
      ),
    ).toEqual([
      'Temple Renovation',
      'Temple Renovation drive for the committee year.',
      'Sep 12, 2026',
      '₹3,000',
      'Completed',
    ])
    expect(rows(wrapper).map((r) => r.find('.cell-status').text())).toEqual([
      'Completed',
      'In progress',
      'Not collected',
    ])
    expect(buttonsBy(first, 'data-action')).toEqual(['View', 'Edit', 'History', 'Delete'])
  })

  it('shows status and the same actions on voluntary cards', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary&view=card`)
    expect(wrapper.find('[data-testid="voluntary-vc-2-status"]').text()).toBe('In progress')
    expect(wrapper.find('[data-testid="voluntary-vc-2-meta-createdOn"]').text()).toContain(
      'Aug 2, 2026',
    )
    expect(buttonsBy(wrapper.find('[data-testid="voluntary-cards"]'), 'data-action')).toHaveLength(
      12,
    )
  })

  it.each([
    { create: true, update: false, del: false, actions: ['View', 'History'], add: true },
    { create: false, update: true, del: false, actions: ['View', 'Edit', 'History'], add: false },
    { create: false, update: false, del: true, actions: ['View', 'History', 'Delete'], add: false },
  ])('follows Finance permissions for the Active committee: %o', async (c) => {
    Object.assign(financePerms, { create: c.create, update: c.update, delete: c.del })
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    expect(buttonsBy(rows(wrapper)[0]!, 'data-action')).toEqual(c.actions)
    expect(wrapper.find('[data-testid="create-voluntary"]').exists()).toBe(c.add)
  })

  it('edits a voluntary contribution with the prefilled form', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    await rows(wrapper)[1]!.find('[data-action="Edit"]').trigger('click')
    const form = wrapper.findComponent(VoluntaryContributionForm)
    expect(form.props('initialData')).toMatchObject({ name: 'Flood Relief' })
    form.vm.$emit('submit', { name: 'Flood Relief', description: 'Updated description' })
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Voluntary contribution updated.' }),
    )
    expect(rows(wrapper)[1]!.find('.cell-description').text()).toBe('Updated description')
  })

  it('deletes a contribution without amounts and keeps one with amounts', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary`)
    const confirm = async (index: number) => {
      await rows(wrapper)[index]!.find('[data-action="Delete"]').trigger('click')
      wrapper.findComponent({ name: 'ConfirmDialog' }).vm.$emit('confirm')
      await settle()
    }
    await confirm(2)
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Voluntary contribution deleted.' }),
    )
    expect(rows(wrapper).map((r) => r.find('.cell-name').text())).not.toContain('Book Drive')
    await confirm(0)
    expect(toastAdd).toHaveBeenLastCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'Delete the recorded amounts before deleting this contribution.',
      }),
    )
    expect(rows(wrapper)[0]!.find('.cell-name').text()).toBe('Temple Renovation')
  })

  it('opens the history drawer titled with the contribution, also when Inactive', async () => {
    const { wrapper } = await mountFinance(`${URL}?tab=voluntary&committeeId=${INACTIVE}`)
    await rows(wrapper)[0]!.find('[data-action="History"]').trigger('click')
    await settle()
    const drawer = wrapper.find('.history-drawer')
    expect(drawer.attributes('data-title')).toBe('Diwali Celebration')
    expect(drawer.findAll('.history-entry').map((e) => e.text())).toEqual([
      'Recorded member amounts',
      'Created voluntary contribution Diwali Celebration',
    ])
  })
})
