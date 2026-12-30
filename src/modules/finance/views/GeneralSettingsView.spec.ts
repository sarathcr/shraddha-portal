import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { mockCommittees } from '@/mocks/fixtures/committee.fixture'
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

const ACTIVE = 'committee-2026'
const INACTIVE = 'committee-2025'
const URL = '/settings/general'

const amountInput = (wrapper: VueWrapper) =>
  wrapper.get<HTMLInputElement>('[data-testid="monthly-amount"]')
const saveWith = async (wrapper: VueWrapper, value: string) => {
  await amountInput(wrapper).setValue(value)
  await wrapper.get('form').trigger('submit')
  await settle()
}

const UPCOMING = 'committee-2027'
const TODAY = new Date(2026, 10, 25)
const notice = (wrapper: VueWrapper) => wrapper.find('[data-testid="amount-locked-notice"]')
const badge = (wrapper: VueWrapper) => wrapper.get('[data-testid="monthly-amount-badge"]')
const saveButton = (wrapper: VueWrapper) => wrapper.find('[data-testid="save-settings"]')

describe('GeneralSettingsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Only Date is faked, so the client's "upcoming" check matches the mock's today
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(TODAY)
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundCollections(TODAY)
  })
  afterEach(() => {
    vi.useRealTimers()
    mockCommittees.forEach((c) => (c.isActive = c.id === ACTIVE))
    vi.restoreAllMocks()
  })

  it('defaults to the earliest upcoming committee, editable and not configured', async () => {
    const { wrapper, router } = await mountFinance(URL)
    expect(router.currentRoute.value.query).toEqual({ committeeId: UPCOMING })
    expect(wrapper.findComponent(CommitteeSelect).props('modelValue')).toBe(UPCOMING)
    expect(amountInput(wrapper).element.value).toBe('')
    expect(amountInput(wrapper).attributes()).not.toHaveProperty('disabled')
    expect(badge(wrapper).text()).toBe('Not configured')
    expect(badge(wrapper).attributes('data-tone')).toBe('warning')
    expect(saveButton(wrapper).attributes()).not.toHaveProperty('disabled')
    expect(notice(wrapper).exists()).toBe(false)
    expect(wrapper.find('label[for="fund-committee-select"]').text()).toBe('Committee Year')
  })

  it('shows Monthly Collection as a plain section, not an accordion, inside the panel', async () => {
    const { wrapper } = await mountFinance(URL)
    const panel = wrapper.get('[data-testid="settings-panel"]')
    expect(panel.classes()).toEqual(
      expect.arrayContaining(['rounded-shr-12', 'border', 'border-neutral-border']),
    )
    const section = panel.get('[data-testid="monthly-collection-settings"]')
    expect(section.find('button[aria-expanded]').exists()).toBe(false)
    expect(section.get('h2').text()).toBe('Monthly Collection')
    expect(section.text()).toContain('Amount each member contributes per month, per committee year')
    expect(section.find('.pi-wallet').exists()).toBe(true)
  })

  it('saves the amount for the upcoming committee with a toast and the last update', async () => {
    const spy = vi.spyOn(fundCollectionService, 'saveSettings')
    const { wrapper } = await mountFinance(URL)
    await saveWith(wrapper, '500')
    expect(spy).toHaveBeenCalledWith({ committeeId: UPCOMING, monthlyAmountPerMember: 500 })
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Monthly collection amount saved.' }),
    )
    expect(wrapper.get('[data-testid="settings-updated"]').text()).toBe(
      'Last updated Nov 25, 2026 by Arun Kumar',
    )
    expect(badge(wrapper).text()).toBe('₹500.00 / member')
  })

  it('validates the amount without a request', async () => {
    const spy = vi.spyOn(fundCollectionService, 'saveSettings')
    const { wrapper } = await mountFinance(URL)
    const error = () => wrapper.get('[data-testid="monthly-amount-error"]').text()
    await saveWith(wrapper, '')
    expect(error()).toBe('Enter an amount greater than 0.')
    await saveWith(wrapper, '-1')
    expect(error()).toBe('Enter an amount greater than 0.')
    await saveWith(wrapper, '1.234')
    expect(error()).toBe('Use at most 2 decimals.')
    expect(spy).not.toHaveBeenCalled()
  })

  it('shows an API field error under the field', async () => {
    vi.spyOn(fundCollectionService, 'saveSettings').mockImplementationOnce(() =>
      fundCollectionService.saveSettings({ committeeId: UPCOMING, monthlyAmountPerMember: 0 }),
    )
    const { wrapper } = await mountFinance(URL)
    await saveWith(wrapper, '5')
    expect(wrapper.get('[data-testid="monthly-amount-error"]').text()).toBe(
      'Amount must be greater than 0.',
    )
  })

  it('disables the amount and Save for a committee that has started, with the notice', async () => {
    const { wrapper } = await mountFinance(`${URL}?committeeId=${ACTIVE}`)
    expect(amountInput(wrapper).element.value).toBe('500')
    expect(amountInput(wrapper).attributes()).toHaveProperty('disabled')
    expect(saveButton(wrapper).attributes()).toHaveProperty('disabled')
    expect(badge(wrapper).text()).toBe('₹500.00 / member')
    expect(notice(wrapper).text()).toBe(
      'The monthly collection amount can only be set before committee 2026-2027 starts.',
    )
    const past = await mountFinance(`${URL}?committeeId=${INACTIVE}`)
    expect(notice(past.wrapper).text()).toContain('before committee 2025-2026 starts.')
  })

  it('selects the Active committee and asks for the next one when none is upcoming', async () => {
    const index = mockCommittees.findIndex((c) => c.id === UPCOMING)
    const [upcoming] = mockCommittees.splice(index, 1)
    try {
      const { wrapper, router } = await mountFinance(URL)
      expect(router.currentRoute.value.query).toEqual({ committeeId: ACTIVE })
      expect(notice(wrapper).text()).toBe(
        'You can only set the monthly collection amount before the committee year starts. Create a new committee to set the amount.',
      )
    } finally {
      mockCommittees.splice(index, 0, upcoming!)
    }
  })

  it('disables the field and hides Save without Settings update permission', async () => {
    financePerms.update = false
    const { wrapper } = await mountFinance(URL)
    expect(amountInput(wrapper).attributes()).toHaveProperty('disabled')
    expect(saveButton(wrapper).exists()).toBe(false)
  })

  it('shows the 409 with a toast and reloads when the committee can no longer be set', async () => {
    vi.spyOn(fundCollectionService, 'saveSettings').mockImplementationOnce(() =>
      fundCollectionService.saveSettings({ committeeId: ACTIVE, monthlyAmountPerMember: 600 }),
    )
    const load = vi.spyOn(fundCollectionService, 'getSettings')
    const { wrapper } = await mountFinance(URL)
    await saveWith(wrapper, '600')
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        summary: 'Save failed',
        detail: 'The monthly collection amount can only be set before committee 2026-2027 starts.',
      }),
    )
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('reloads the amount when the committee changes, and shows a failed load without Retry', async () => {
    const spy = vi.spyOn(fundCollectionService, 'getSettings')
    spy.mockRejectedValueOnce(new Error('Down'))
    const { wrapper } = await mountFinance(URL)
    const error = wrapper.get('[data-testid="settings-error"]')
    expect(error.text()).toContain('Down')
    expect(error.find('button').exists()).toBe(false)
    wrapper.findComponent(CommitteeSelect).vm.$emit('update:modelValue', ACTIVE)
    await settle()
    expect(spy).toHaveBeenLastCalledWith(ACTIVE)
    expect(amountInput(wrapper).element.value).toBe('500')
  })

  it('shows the committee error without Retry', async () => {
    const { financeCommitteeService } = await import('../services/financeCommitteeService')
    vi.spyOn(financeCommitteeService, 'listCommittees').mockRejectedValueOnce(new Error('Offline'))
    const { wrapper } = await mountFinance(URL)
    const error = wrapper.get('[data-testid="committee-error"]')
    expect(error.text()).toContain('Offline')
    expect(error.find('button').exists()).toBe(false)
  })

  it('shows the reusable no-record state when there are no committees', async () => {
    const { financeCommitteeService } = await import('../services/financeCommitteeService')
    vi.spyOn(financeCommitteeService, 'listCommittees').mockResolvedValueOnce([])
    const { wrapper } = await mountFinance(URL)
    const empty = wrapper.get('[data-testid="no-committee"]')
    expect(empty.attributes('role')).toBe('status')
    expect(empty.text()).toBe('No records found')
    expect(wrapper.get('[data-testid="committee-required-note"]').text()).toBe(
      'A committee is required to set the monthly collection amount.',
    )
    expect(wrapper.find('[data-testid="monthly-collection-settings"]').exists()).toBe(false)
    expect(wrapper.find('label[for="fund-committee-select"]').exists()).toBe(false)
  })
})
