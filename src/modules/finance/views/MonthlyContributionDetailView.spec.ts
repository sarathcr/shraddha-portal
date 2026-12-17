import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import { mockCommittees } from '@/mocks/fixtures/committee.fixture'
import { resetMockFundCollections } from '@/mocks/fixtures/voluntaryContribution.fixture'
import MemberAmountDialog from '../components/MemberAmountDialog.vue'
import MarkPaidDialog from '../components/MarkPaidDialog.vue'
import { fundCollectionService } from '../services/fundCollectionService'
import { findMonthRecord } from '@/mocks/fixtures/fundCollection.fixture'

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

const ACTIVE = 'committee-2026'
const INACTIVE = 'committee-2025'
const BASE = '/admin/finance/fund-collection/monthly'
const url = (month: string, committeeId = ACTIVE) =>
  `${BASE}/${month}?committeeId=${committeeId}&view=card`

const accordion = (wrapper: VueWrapper, groupId: string) =>
  wrapper.find(`[data-testid="accordion-${groupId}"]`)
const expand = async (wrapper: VueWrapper, groupId: string) => {
  await accordion(wrapper, groupId).find('button[aria-expanded]').trigger('click')
}
const memberRow = (wrapper: VueWrapper, groupId: string, memberId: string) =>
  accordion(wrapper, groupId).find(`[data-row="${memberId}"]`)
const status = (wrapper: VueWrapper, groupId: string, memberId: string) =>
  memberRow(wrapper, groupId, memberId).find('.cell-status').text()
const saveAmount = async (wrapper: VueWrapper, amount: number, paidOn = '2026-11-20') => {
  wrapper.findComponent(MemberAmountDialog).vm.$emit('save', { amount, paidOn })
  await settle()
}

describe('MonthlyContributionDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
    resetMockFundCollections(new Date(2026, 10, 25))
  })
  afterEach(() => {
    mockCommittees.forEach((c) => (c.isActive = c.id === ACTIVE))
    vi.restoreAllMocks()
  })

  it('shows the month, committee, status and totals with collapsed accordions', async () => {
    const { wrapper } = await mountFinance(url('2026-09'))
    expect(wrapper.find('h1').text()).toBe('Monthly Contribution – September 2026')
    expect(document.title).toBe('Monthly Contribution – September 2026')
    const context = wrapper.find('[data-testid="committee-context"]').text()
    expect(context).toContain('Committee 2026-2027')
    expect(context).toContain('Apr 1, 2026 – Mar 31, 2027')
    expect(wrapper.find('[data-testid="month-status"]').text()).toBe('In progress')
    expect(wrapper.find('[data-testid="month-expected"]').text()).toBe('Expected ₹2,500')
    expect(wrapper.find('[data-testid="month-collected"]').text()).toBe('Collected ₹2,000')
    expect(wrapper.findAll('[aria-expanded="false"]')).toHaveLength(2)
    const toggle = accordion(wrapper, 'fg-1').get('button[aria-expanded]')
    expect(toggle.attributes('aria-label')).toBe(
      'Annual Fund, collected ₹1,000.00, 2 of 3 paid, Not transferred',
    )
    const header = accordion(wrapper, 'fg-1').text()
    expect(header).toContain('Coordinator: Asha Nair')
    expect(header).toContain('₹1,500.00')
    expect(header).toContain('Paid2 of 3')
    expect(header).toContain('Not transferred')
  })

  it('lists members with due, paid amount, paid date and status', async () => {
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    expect(accordion(wrapper, 'fg-3').find('button').attributes('aria-expanded')).toBe('false')
    const pending = memberRow(wrapper, 'fg-1', 'u1')
    expect(
      ['memberName', 'dueAmount', 'paidAmount', 'paidOn', 'status'].map((k) =>
        pending.find(`.cell-${k}`).text(),
      ),
    ).toEqual(['Aarav Mehta', '₹500', '—', '—', 'Pending'])
    expect(memberRow(wrapper, 'fg-1', 'u3').find('.cell-paidOn').text()).toBe('Sep 30, 2026')
    expect(status(wrapper, 'fg-1', 'u3')).toBe('Paid')
  })

  it('adds, edits and deletes a member amount, updating totals', async () => {
    const setAmount = vi.spyOn(fundCollectionService, 'setMemberAmount')
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="add-fg-1-u1"]').trigger('click')
    expect(wrapper.findComponent(MemberAmountDialog).props()).toMatchObject({
      mode: 'add',
      memberName: 'Aarav Mehta',
      defaultAmount: 500,
    })
    await saveAmount(wrapper, 500, '2026-09-10')
    expect(setAmount).toHaveBeenCalledWith(
      { kind: 'monthly', key: '2026-09', fundGroupId: 'fg-1', memberId: 'u1' },
      { committeeId: ACTIVE, amount: 500, paidOn: '2026-09-10' },
    )
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Amount added.' }))
    expect(status(wrapper, 'fg-1', 'u1')).toBe('Paid')
    expect(wrapper.find('[data-testid="month-status"]').text()).toBe('Completed')
    expect(accordion(wrapper, 'fg-1').get('[data-testid="stat-paid"]').text()).toContain('3 of 3')

    await wrapper.find('[data-testid="edit-fg-1-u1"]').trigger('click')
    expect(wrapper.findComponent(MemberAmountDialog).props()).toMatchObject({
      mode: 'edit',
      defaultAmount: 500,
      initialPaidOn: '2026-09-10',
    })
    await saveAmount(wrapper, 450)
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Amount updated.' }))
    expect(wrapper.find('[data-testid="month-collected"]').text()).toBe('Collected ₹2,450')

    await wrapper.find('[data-testid="delete-fg-1-u1"]').trigger('click')
    wrapper.findComponent({ name: 'ConfirmDialog' }).vm.$emit('confirm')
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Amount deleted.' }))
    expect(status(wrapper, 'fg-1', 'u1')).toBe('Pending')
    expect(wrapper.find('[data-testid="month-status"]').text()).toBe('In progress')
  })

  it('shows API field errors in the dialog and closes on cancel', async () => {
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="add-fg-1-u1"]').trigger('click')
    await saveAmount(wrapper, 500, '2026-12-01')
    const dialog = wrapper.findComponent(MemberAmountDialog)
    expect(dialog.props('error')).toBe('Paid date cannot be in the future.')
    dialog.vm.$emit('close')
    await settle()
    expect(wrapper.findComponent(MemberAmountDialog).props('mode')).toBeNull()
  })

  it('shows other save errors in the dialog with a toast', async () => {
    vi.spyOn(fundCollectionService, 'setMemberAmount').mockRejectedValueOnce(new Error('Offline'))
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="add-fg-1-u1"]').trigger('click')
    await saveAmount(wrapper, 500)
    expect(wrapper.findComponent(MemberAmountDialog).props('error')).toBe('Offline')
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
  })

  it('hides Delete Amount without delete permission', async () => {
    financePerms.delete = false
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    expect(wrapper.find('[data-testid="add-fg-1-u1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="edit-fg-1-u3"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid^="delete-"]').exists()).toBe(false)
  })

  it('is read-only with the notice for an Inactive committee', async () => {
    const { wrapper } = await mountFinance(url('2026-02', INACTIVE))
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').text()).toBe(
      'Committee 2025-2026 is inactive. Its contributions are view-only.',
    )
    await expand(wrapper, 'fg-1')
    expect(status(wrapper, 'fg-1', 'u1')).toBe('Pending')
    expect(wrapper.find('[data-testid^="add-"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid^="edit-"]').exists()).toBe(false)
  })

  it('reloads into read-only after a 409 on an amount', async () => {
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    mockCommittees.find((c) => c.id === ACTIVE)!.isActive = false
    await wrapper.find('[data-testid="add-fg-1-u1"]').trigger('click')
    await saveAmount(wrapper, 500)
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'Committee 2026-2027 is inactive. Contributions cannot be changed.',
      }),
    )
    expect(wrapper.findComponent(MemberAmountDialog).props('mode')).toBeNull()
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid^="add-"]').exists()).toBe(false)
  })

  it('reloads after a 409 on delete', async () => {
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    mockCommittees.find((c) => c.id === ACTIVE)!.isActive = false
    await wrapper.find('[data-testid="delete-fg-1-u3"]').trigger('click')
    wrapper.findComponent({ name: 'ConfirmDialog' }).vm.$emit('confirm')
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ summary: 'Delete failed' }))
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').exists()).toBe(true)
  })

  it('opens the current month straight on its fund groups, with no Generate option', async () => {
    const { wrapper } = await mountFinance(url('2026-11'))
    expect(wrapper.findAll('[data-testid^="accordion-"]')).toHaveLength(3)
    expect(wrapper.find('[data-testid="month-expected"]').text()).toBe('Expected ₹3,500')
    expect(wrapper.text()).not.toContain('Contributions not generated')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Generate Contribution')).toBe(false)
    await expand(wrapper, 'fg-2')
    expect(memberRow(wrapper, 'fg-2', 'u2').find('.cell-dueAmount').text()).toBe('₹500')
    expect(status(wrapper, 'fg-2', 'u2')).toBe('Pending')
  })

  it('says so when a month has no fund groups', async () => {
    findMonthRecord(ACTIVE, '2026-11')!.fundGroups = []
    const { wrapper } = await mountFinance(url('2026-11'))
    expect(wrapper.find('[data-testid="no-fund-groups"]').text()).toContain(
      'No fund groups for this month.',
    )
    expect(wrapper.find('[data-testid="fund-group-accordion"]').exists()).toBe(false)
  })

  describe('Export CSV', () => {
    const stubDownload = () => {
      const create = vi.fn<(blob: Blob) => string>(() => 'blob:csv')
      Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() })
      const names: string[] = []
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        names.push(this.download)
      })
      return { create, names }
    }

    it('is a primary button on the right of the page title, not in the figures row', async () => {
      const { wrapper } = await mountFinance(url('2026-09'))
      const actions = wrapper.get('.page-actions')
      expect(actions.find('[data-testid="export-csv"]').exists()).toBe(true)
      const figures = wrapper.get('[data-testid="month-collected"]').element.parentElement!
      expect(figures.querySelector('[data-testid="export-csv"]')).toBeNull()
      const button = wrapper
        .findAllComponents({ name: 'AppButton' })
        .find((b) => b.attributes('data-testid') === 'export-csv')!
      expect(button.props('variant')).toBe('primary')
    })

    it('downloads the month as monthly-collection-<month>.csv', async () => {
      const { create, names } = stubDownload()
      const { wrapper } = await mountFinance(url('2026-09'))
      await wrapper.get('[data-testid="export-csv"]').trigger('click')
      expect(names).toEqual(['monthly-collection-2026-09.csv'])
      expect(create.mock.calls[0]![0].type).toBe('text/csv;charset=utf-8')
    })

    it('is available to read-only users and on an Inactive committee', async () => {
      Object.assign(financePerms, { create: false, update: false, delete: false })
      const readOnly = await mountFinance(url('2026-09'))
      expect(
        readOnly.wrapper.get('[data-testid="export-csv"]').attributes('disabled'),
      ).toBeUndefined()
      const inactive = await mountFinance(url('2026-02', INACTIVE))
      expect(
        inactive.wrapper.get('[data-testid="export-csv"]').attributes('disabled'),
      ).toBeUndefined()
    })

    it('is disabled for a month without fund groups', async () => {
      const { names } = stubDownload()
      findMonthRecord(ACTIVE, '2026-11')!.fundGroups = []
      const { wrapper } = await mountFinance(url('2026-11'))
      const button = wrapper.get('[data-testid="export-csv"]')
      expect(button.attributes()).toHaveProperty('disabled')
      await button.trigger('click')
      expect(names).toEqual([])
    })
  })

  it('wraps every state in the bordered panel', async () => {
    for (const month of ['2026-09', '2026-11', '2026-12']) {
      const { wrapper } = await mountFinance(url(month))
      const panel = wrapper.find('[data-testid="detail-panel"]')
      expect(panel.classes()).toEqual(
        expect.arrayContaining(['rounded-shr-12', 'border', 'border-neutral-border']),
      )
      expect(
        panel.find('[data-testid="committee-context"], [data-testid="detail-not-found"]').exists(),
      ).toBe(true)
      wrapper.unmount()
    }
  })

  it('marks a Pending member as paid with a comment, and removes the mark', async () => {
    const mark = vi.spyOn(fundCollectionService, 'markMemberPaid')
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="mark-paid-fg-1-u1"]').trigger('click')
    const dialog = wrapper.findComponent(MarkPaidDialog)
    expect(dialog.props('memberName')).toBe('Aarav Mehta')
    dialog.vm.$emit('save', 'Member on long-term medical leave; waived by committee.')
    await settle()
    expect(mark).toHaveBeenCalledWith(
      { kind: 'monthly', key: '2026-09', fundGroupId: 'fg-1', memberId: 'u1' },
      { committeeId: ACTIVE, comment: 'Member on long-term medical leave; waived by committee.' },
    )
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Marked as paid.' }))
    expect(status(wrapper, 'fg-1', 'u1')).toContain('Marked as paid')
    // Collected doesn't change; the member counts as paid
    expect(wrapper.find('[data-testid="month-collected"]').text()).toBe('Collected ₹2,000')
    expect(wrapper.find('[data-testid="month-status"]').text()).toBe('Completed')

    await wrapper.find('[data-testid="remove-mark-fg-1-u1"]').trigger('click')
    const confirm = wrapper.findComponent({ name: 'ConfirmDialog' })
    expect(confirm.props('confirmLabel')).toBe('Remove Mark')
    confirm.vm.$emit('confirm')
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Mark removed.' }))
    expect(status(wrapper, 'fg-1', 'u1')).toBe('Pending')
  })

  it('marks a Pending member as not paid with a comment, and removes the mark', async () => {
    const mark = vi.spyOn(fundCollectionService, 'markMemberNotPaid')
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="mark-not-paid-fg-1-u1"]').trigger('click')
    const dialog = wrapper.findComponent(MarkPaidDialog)
    expect(dialog.props()).toMatchObject({ memberName: 'Aarav Mehta', variant: 'not-paid' })
    dialog.vm.$emit('save', 'Member opted out for this month.')
    await settle()
    expect(mark).toHaveBeenCalledWith(
      { kind: 'monthly', key: '2026-09', fundGroupId: 'fg-1', memberId: 'u1' },
      { committeeId: ACTIVE, comment: 'Member opted out for this month.' },
    )
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Marked as not paid.' }),
    )
    expect(status(wrapper, 'fg-1', 'u1')).toContain('Not Paid')
    expect(wrapper.find('[data-testid="month-status"]').text()).toBe('Completed')

    await wrapper.find('[data-testid="remove-mark-fg-1-u1"]').trigger('click')
    wrapper.findComponent({ name: 'ConfirmDialog' }).vm.$emit('confirm')
    await settle()
    expect(status(wrapper, 'fg-1', 'u1')).toBe('Pending')
  })

  it('reports a Mark as Not Paid failure by name', async () => {
    vi.spyOn(fundCollectionService, 'markMemberNotPaid').mockRejectedValueOnce(
      Object.assign(new Error('boom'), { response: { status: 500, data: {} } }),
    )
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="mark-not-paid-fg-1-u1"]').trigger('click')
    wrapper.findComponent(MarkPaidDialog).vm.$emit('save', 'Opted out')
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Mark as Not Paid failed' }),
    )
  })

  it('keeps the Mark as Paid dialog open with an API comment error', async () => {
    vi.spyOn(fundCollectionService, 'markMemberPaid').mockImplementationOnce((target, payload) =>
      fundCollectionService.markMemberPaid(target, { ...payload, comment: ' ' }),
    )
    const { wrapper } = await mountFinance(url('2026-09'))
    await expand(wrapper, 'fg-1')
    await wrapper.find('[data-testid="mark-paid-fg-1-u1"]').trigger('click')
    wrapper.findComponent(MarkPaidDialog).vm.$emit('save', 'Waived')
    await settle()
    expect(wrapper.findComponent(MarkPaidDialog).props()).toMatchObject({
      memberName: 'Aarav Mehta',
      error: 'Comment is required.',
    })
    wrapper.findComponent(MarkPaidDialog).vm.$emit('close')
    await settle()
    expect(wrapper.findComponent(MarkPaidDialog).props('memberName')).toBeNull()
  })

  it('offers no member actions once the group is transferred', async () => {
    const { wrapper } = await mountFinance(url('2026-08'))
    await expand(wrapper, 'fg-1')
    expect(accordion(wrapper, 'fg-1').find('.action-menu button').exists()).toBe(false)
    await expand(wrapper, 'fg-3')
    expect(accordion(wrapper, 'fg-3').find('[data-testid="remove-mark-fg-3-u7"]').exists()).toBe(
      true,
    )
  })

  it('shows Month not found for a future month, with Back to the listing', async () => {
    const { wrapper, router } = await mountFinance(url('2026-12'))
    expect(wrapper.find('[data-testid="detail-not-found"]').text()).toContain('Month not found')
    await wrapper.find('[data-testid="detail-not-found"] button').trigger('click')
    await settle()
    expect(router.currentRoute.value.query).toEqual({
      committeeId: ACTIVE,
      tab: 'monthly',
      view: 'card',
    })
  })

  it('shows other errors with Retry', async () => {
    vi.spyOn(fundCollectionService, 'getMonthlyDetail').mockRejectedValueOnce(new Error('Down'))
    const { wrapper } = await mountFinance(url('2026-09'))
    expect(wrapper.find('[data-testid="detail-error"]').text()).toContain('Down')
    await wrapper.find('[data-testid="detail-error"] button').trigger('click')
    await settle()
    expect(wrapper.find('[data-testid="accordion-fg-1"]').exists()).toBe(true)
  })
})
