import { beforeEach, describe, expect, it, vi } from 'vitest'
import { financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import { resetMockFundCollections } from '@/mocks/fixtures/voluntaryContribution.fixture'
import MemberAmountDialog from '../components/MemberAmountDialog.vue'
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

const BASE = '/admin/finance/fund-collection/voluntary'

describe('VoluntaryContributionDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
    resetMockFundCollections(new Date(2026, 10, 25))
  })

  it('shows context, status and Collected, with accordions without due or expected', async () => {
    const { wrapper } = await mountFinance(`${BASE}/vc-2?committeeId=committee-2026&view=card`)
    expect(wrapper.find('h1').text()).toBe('Voluntary Contribution – Flood Relief')
    expect(document.title).toBe('Voluntary Contribution – Flood Relief')
    const context = wrapper.find('[data-testid="voluntary-context"]').text()
    expect(context).toContain('Committee 2026-2027')
    expect(context).toContain('Flood Relief drive for the committee year.')
    expect(context).toContain('Created Aug 2, 2026')
    expect(wrapper.find('[data-testid="voluntary-status"]').text()).toBe('In progress')
    expect(wrapper.find('[data-testid="voluntary-collected"]').text()).toBe('Collected ₹3,000')
    const header = wrapper.find('[data-testid="accordion-fg-1"]')
    expect(header.get('[data-testid="stat-collected"]').text()).toContain('₹1,500.00')
    expect(header.find('[data-testid="stat-expected"]').exists()).toBe(false)
    expect(header.text()).toContain('Paid2 of 3')
    await header.find('button[aria-expanded]').trigger('click')
    expect(header.find('.cell-dueAmount').exists()).toBe(false)
    expect(header.find('[data-row="u1"] .cell-status').text()).toBe('Pending')
    const panel = wrapper.get('[data-testid="detail-panel"]')
    expect(panel.classes()).toEqual(
      expect.arrayContaining(['rounded-shr-12', 'border', 'border-neutral-border', 'p-shr-lg']),
    )
    expect(panel.find('[data-testid="voluntary-context"]').exists()).toBe(true)
    expect(panel.find('[data-testid="accordion-fg-1"]').exists()).toBe(true)
  })

  it('opens voluntary Add Amount empty and Edit Amount with the paid amount', async () => {
    const { wrapper } = await mountFinance(`${BASE}/vc-2?committeeId=committee-2026`)
    await wrapper.find('[data-testid="accordion-fg-1"] button[aria-expanded]').trigger('click')
    await wrapper.find('[data-testid="add-fg-1-u1"]').trigger('click')
    expect(wrapper.findComponent(MemberAmountDialog).props('defaultAmount')).toBeNull()
    wrapper.findComponent(MemberAmountDialog).vm.$emit('close')
    await wrapper.find('[data-testid="edit-fg-1-u3"]').trigger('click')
    expect(wrapper.findComponent(MemberAmountDialog).props('defaultAmount')).toBe(750)
  })

  it('adds an amount with the contribution id, updating status and Collected', async () => {
    const setAmount = vi.spyOn(fundCollectionService, 'setMemberAmount')
    const { wrapper } = await mountFinance(`${BASE}/vc-5`)
    expect(wrapper.find('[data-testid="voluntary-status"]').text()).toBe('Not collected')
    await wrapper.find('[data-testid="accordion-fg-1"] button[aria-expanded]').trigger('click')
    await wrapper.find('[data-testid="add-fg-1-u1"]').trigger('click')
    wrapper
      .findComponent(MemberAmountDialog)
      .vm.$emit('save', { amount: 1000, paidOn: '2026-11-25' })
    await settle()
    expect(setAmount).toHaveBeenCalledWith(
      { kind: 'voluntary', key: 'vc-5', fundGroupId: 'fg-1', memberId: 'u1' },
      { committeeId: 'committee-2026', amount: 1000, paidOn: '2026-11-25' },
    )
    expect(wrapper.find('[data-testid="voluntary-status"]').text()).toBe('In progress')
    expect(wrapper.find('[data-testid="voluntary-collected"]').text()).toBe('Collected ₹1,000')
    await wrapper.find('[data-testid="delete-fg-1-u1"]').trigger('click')
    wrapper.findComponent({ name: 'ConfirmDialog' }).vm.$emit('confirm')
    await settle()
    expect(wrapper.find('[data-testid="voluntary-status"]').text()).toBe('Not collected')
  })

  it('is read-only for an Inactive committee and returns to the Voluntary tab', async () => {
    const { wrapper, router } = await mountFinance(`${BASE}/vc-3?view=card`)
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').exists()).toBe(true)
    await wrapper.find('[data-testid="accordion-fg-1"] button[aria-expanded]').trigger('click')
    expect(wrapper.find('[data-testid^="edit-"]').exists()).toBe(false)
    await wrapper.find('[data-testid="page-back"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.query).toEqual({
      committeeId: 'committee-2025',
      tab: 'voluntary',
      view: 'card',
    })
  })

  it('shows an empty state when no fund groups take part', async () => {
    vi.spyOn(fundCollectionService, 'getVoluntaryDetail').mockResolvedValueOnce({
      id: 'vc-x',
      committeeId: 'committee-2026',
      name: 'Empty',
      description: '',
      createdOn: '2026-11-01T00:00:00Z',
      collectedAmount: 0,
      status: 'not-collected',
      committee: {
        id: 'committee-2026',
        year: '2026-2027',
        startDate: '2026-04-01',
        endDate: '2027-03-31',
        isActive: true,
      },
      fundGroups: [],
    })
    const { wrapper } = await mountFinance(`${BASE}/vc-x`)
    expect(wrapper.text()).toContain('No fund group collections yet')
    expect(wrapper.text()).toContain('No description')
  })

  it('shows Voluntary contribution not found for a 404', async () => {
    const { wrapper } = await mountFinance(`${BASE}/missing?committeeId=committee-2026`)
    expect(
      wrapper.get('[data-testid="detail-panel"] [data-testid="detail-not-found"]').text(),
    ).toContain('Voluntary contribution not found')
  })

  /** Captures each downloaded file's name, and the Blob behind it */
  const stubDownload = () => {
    const blobs: Blob[] = []
    Object.assign(URL, {
      createObjectURL: vi.fn((blob: Blob) => (blobs.push(blob), 'blob:csv')),
      revokeObjectURL: vi.fn(),
    })
    const names: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download)
    })
    return { names, blobs }
  }
  const csvOf = async (blob: Blob) =>
    new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).replace(/^\uFEFF/, ''))
      reader.readAsText(blob)
    })
  const FLOOD = `${BASE}/vc-2?committeeId=committee-2026&search=flood`

  describe('Export CSV', () => {
    it('exports every group from a primary button on the right of the title', async () => {
      const { names, blobs } = stubDownload()
      const { wrapper } = await mountFinance(FLOOD)
      const button = wrapper
        .findAllComponents({ name: 'AppButton' })
        .find((b) => b.attributes('data-testid') === 'export-csv')!
      expect(wrapper.get('.page-actions').find('[data-testid="export-csv"]').exists()).toBe(true)
      expect(button.props('variant')).toBe('primary')
      await button.trigger('click')
      expect(names).toEqual(['voluntary-collection-flood-relief.csv'])
      const lines = (await csvOf(blobs[0]!)).split('\r\n')
      expect(lines[0]).toBe(
        'Fund Group,Coordinator,Member,Paid Amount,Paid On,Status,Transfer Status',
      )
      expect(lines).toHaveLength(1 + 5)
    })

    it('is available to read-only users', async () => {
      Object.assign(financePerms, { create: false, update: false, delete: false })
      const { names } = stubDownload()
      const { wrapper } = await mountFinance(FLOOD)
      await wrapper.get('[data-testid="export-csv"]').trigger('click')
      expect(names).toEqual(['voluntary-collection-flood-relief.csv'])
    })
  })

  it('has no search and lists every fund group, ignoring a groupSearch parameter', async () => {
    const { wrapper } = await mountFinance(`${FLOOD}&groupSearch=youth`)
    expect(wrapper.find('[data-testid="group-search"]').exists()).toBe(false)
    expect(wrapper.find('#voluntary-group-search').exists()).toBe(false)
    expect(
      wrapper.findAll('[data-testid^="accordion-"]').map((a) => a.attributes('data-testid')),
    ).toEqual(['accordion-fg-1', 'accordion-fg-3'])
  })
})
