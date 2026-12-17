import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import { mockCommittees } from '@/mocks/fixtures/committee.fixture'
import { resetMockFundCollections } from '@/mocks/fixtures/voluntaryContribution.fixture'
import TreasurerTransferDialog from '../components/TreasurerTransferDialog.vue'
import { fundCollectionService } from '../services/fundCollectionService'
import {
  resetMockRequests,
  setSimulatedCaller,
  submitWorkflowAction,
} from '@/mocks/fixtures/request.fixture'
import { loadRecords, resetStoredRequests } from '@/mocks/fixtures/requestMockStore'
import { mockTreasurer } from '@/mocks/fundTransferApprovals'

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
// August 2026: Annual Fund transferred; Youth Wing fully paid (one member marked) and ready
const AUGUST = `/admin/finance/fund-collection/monthly/2026-08?committeeId=${ACTIVE}`
const SEPTEMBER = AUGUST.replace('2026-08', '2026-09')
const png = () => new File([new Uint8Array(64)], 'upi-receipt.png', { type: 'image/png' })

const accordion = (wrapper: VueWrapper, id: string) =>
  wrapper.find(`[data-testid="accordion-${id}"]`)
const expand = (wrapper: VueWrapper, id: string) =>
  accordion(wrapper, id).find('button[aria-expanded]').trigger('click')
const transfer = async (wrapper: VueWrapper, id: string, screenshot: File = png()) => {
  await wrapper.get(`[data-testid="transfer-${id}"]`).trigger('click')
  const dialog = wrapper.findComponent(TreasurerTransferDialog)
  dialog.vm.$emit('submit', { amount: dialog.props('group')!.collectedAmount, screenshot })
  await settle()
}
const transferStatus = (wrapper: VueWrapper, id: string) =>
  accordion(wrapper, id).get('[data-testid="group-transfer-status"]').text()

describe('Transfer to Treasurer on the details pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
    resetMockFundCollections(new Date(2026, 10, 25))
    resetStoredRequests()
    resetMockRequests()
  })
  afterEach(() => {
    mockCommittees.forEach((c) => (c.isActive = c.id === ACTIVE))
    vi.restoreAllMocks()
  })

  const treasurer = { ...mockTreasurer, hasApproveReject: true }
  /** The Treasurer decides on the newest Fund Transfer request, as on the Approvals page */
  const decide = (action: 'Approve' | 'Cancel', message?: string) => {
    const request = loadRecords().find((r) => r.fundTransfer)!
    return submitWorkflowAction(request.id, { action, message }, treasurer)
  }

  it('submits the transfer for the full collected amount, awaiting Treasurer approval', async () => {
    const spy = vi.spyOn(fundCollectionService, 'createTransfer')
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    expect(transferStatus(wrapper, 'fg-3')).toBe('Not transferred')
    await transfer(wrapper, 'fg-3')
    expect(spy).toHaveBeenCalledWith(
      { kind: 'monthly', key: '2026-08', fundGroupId: 'fg-3' },
      expect.objectContaining({ committeeId: ACTIVE, amount: 500 }),
    )
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Transfer submitted for Treasurer approval.' }),
    )
    expect(wrapper.findComponent(TreasurerTransferDialog).props('group')).toBeNull()
    expect(transferStatus(wrapper, 'fg-3')).toBe('Awaiting Approval')
    expect(wrapper.find('[data-testid="transfer-fg-3"]').exists()).toBe(false)
    const awaiting = accordion(wrapper, 'fg-3').get('[data-testid="transfer-awaiting"]')
    expect(awaiting.text()).toContain('Submitted ₹500.00')
    expect(awaiting.text()).toContain('Awaiting Treasurer approval')
    const request = loadRecords().find((r) => r.fundTransfer)!
    expect(request).toMatchObject({
      title: 'Fund Transfer – Youth Wing – August 2026',
      status: 'Pending',
      stages: [{ stageName: 'Treasurer', approverUserId: mockTreasurer.userId }],
    })
    // The link is for the Treasurer only: the coordinator here does not see it
    expect(accordion(wrapper, 'fg-3').find('[data-testid^="transfer-request-link"]').exists()).toBe(
      false,
    )
    // As the Treasurer, it sits in the accordion header, beside the transfer badge, not in the bar
    setSimulatedCaller(mockTreasurer)
    const asTreasurer = (await mountFinance(AUGUST)).wrapper
    expect(
      accordion(asTreasurer, 'fg-3')
        .find('[data-testid="transfer-awaiting"] a[href^="/approvals"]')
        .exists(),
    ).toBe(false)
    const link = accordion(asTreasurer, 'fg-3').get('[data-testid="transfer-request-link-fg-3"]')
    expect(link.attributes('href')).toBe(`/approvals/${request.id}`)
  })

  it('shows Transferred once the Treasurer approves, with who approved it', async () => {
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    await transfer(wrapper, 'fg-3')
    expect(decide('Approve').status).toBe(200)
    const reloaded = (await mountFinance(AUGUST)).wrapper
    await expand(reloaded, 'fg-3')
    expect(transferStatus(reloaded, 'fg-3')).toBe('Transferred')
    const details = accordion(reloaded, 'fg-3').get('[data-testid="transfer-details"]')
    expect(details.text()).toContain('Transferred ₹500.00')
    expect(details.get('[data-testid="transfer-approved-by"]').text()).toContain(
      `Approved by ${mockTreasurer.name}`,
    )
  })

  it('lets the coordinator submit again after the Treasurer rejects, showing the reason', async () => {
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    await transfer(wrapper, 'fg-3')
    expect(decide('Cancel', 'Screenshot is unreadable').status).toBe(200)
    expect(loadRecords().find((r) => r.fundTransfer)!.status).toBe('Cancelled')
    const reloaded = (await mountFinance(AUGUST)).wrapper
    await expand(reloaded, 'fg-3')
    expect(transferStatus(reloaded, 'fg-3')).toBe('Not transferred')
    expect(accordion(reloaded, 'fg-3').get('[data-testid="transfer-rejected"]').text()).toBe(
      'The Treasurer rejected the transfer of ₹500.00: Screenshot is unreadable',
    )
    expect(reloaded.get('[data-testid="transfer-fg-3"]').attributes('disabled')).toBeUndefined()
  })

  it('uses the primary button style for Transfer to Treasurer', async () => {
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    const button = wrapper
      .findAllComponents({ name: 'AppButton' })
      .find((b) => b.attributes('data-testid') === 'transfer-fg-3')!
    expect(button.props('variant')).toBe('primary')
  })

  it('keeps Transfer disabled with a hint until every member is paid or marked', async () => {
    const { wrapper } = await mountFinance(SEPTEMBER)
    await expand(wrapper, 'fg-1')
    expect(wrapper.get('[data-testid="transfer-fg-1"]').attributes()).toHaveProperty('disabled')
    expect(accordion(wrapper, 'fg-1').get('[data-testid="transfer-hint"]').text()).toBe(
      'Available when every member is paid, marked as paid, or marked as not paid.',
    )
  })

  it('keeps the dialog open with the API field error', async () => {
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    await transfer(wrapper, 'fg-3', new File(['x'], 'a.gif', { type: 'image/gif' }))
    const dialog = wrapper.findComponent(TreasurerTransferDialog)
    expect(dialog.props('fieldErrors')).toEqual({
      screenshot: 'Upload a PNG, JPG, WEBP or PDF up to 5 MB.',
    })
    expect(dialog.props('group')).not.toBeNull()
  })

  it('shows other failures in the dialog with a toast', async () => {
    vi.spyOn(fundCollectionService, 'createTransfer').mockRejectedValueOnce(new Error('Down'))
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    await transfer(wrapper, 'fg-3')
    expect(wrapper.findComponent(TreasurerTransferDialog).props('error')).toBe('Down')
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ summary: 'Transfer failed' }))
  })

  it('reloads into read-only after a 409, keeping the transfer details visible', async () => {
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    mockCommittees.find((c) => c.id === ACTIVE)!.isActive = false
    await transfer(wrapper, 'fg-3')
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    expect(wrapper.find('[data-testid="inactive-committee-notice"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid^="transfer-fg"]').exists()).toBe(false)
    await expand(wrapper, 'fg-1')
    expect(accordion(wrapper, 'fg-1').find('[data-testid="transfer-details"]').exists()).toBe(true)
  })

  it('hides Transfer without Finance update permission', async () => {
    financePerms.update = false
    const { wrapper } = await mountFinance(AUGUST)
    await expand(wrapper, 'fg-3')
    expect(wrapper.find('[data-testid="transfer-actions"]').exists()).toBe(false)
  })

  it('records a voluntary transfer, and hides Transfer for an Inactive committee', async () => {
    const { wrapper } = await mountFinance(
      `/admin/finance/fund-collection/voluntary/vc-1?committeeId=${ACTIVE}`,
    )
    await expand(wrapper, 'fg-3')
    await transfer(wrapper, 'fg-3')
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Transfer submitted for Treasurer approval.' }),
    )
    expect(transferStatus(wrapper, 'fg-3')).toBe('Awaiting Approval')
    expect(loadRecords().find((r) => r.fundTransfer)!.title).toBe(
      'Fund Transfer – Youth Wing – Temple Renovation',
    )
    const inactive = await mountFinance(
      `/admin/finance/fund-collection/voluntary/vc-3?committeeId=${INACTIVE}`,
    )
    await expand(inactive.wrapper, 'fg-1')
    expect(inactive.wrapper.find('[data-testid="transfer-fg-1"]').exists()).toBe(false)
  })
})
