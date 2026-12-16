import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buttonsBy, financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { mockFundGroups, resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import FundGroupMemberDialog from '../components/FundGroupMemberDialog.vue'
import { fundGroupService } from '../services/fundGroupService'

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

const URL = '/admin/finance/fund-groups/fg-1?view=card'

describe('FundGroupDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
  })

  it('shows the title, summary and members with the coordinator mark', async () => {
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.find('h1').text()).toBe('Annual Fund')
    const summary = wrapper.find('[data-testid="fund-group-summary"]').text()
    expect(summary).toContain('Primary annual contribution drive.')
    expect(summary).toContain('3')
    expect(summary).toContain('Asha Nair')
    const rows = wrapper.findAll('[data-testid="fund-group-members"] .table-row')
    expect(rows.map((r) => r.find('.cell-name').text())).toEqual([
      'Aarav Mehta',
      'Rohit Patel',
      'Asha Nair',
    ])
    expect(rows[0]!.find('.cell-email').text()).toBe('aarav@shraddha.com')
    expect(rows[2]!.find('[data-testid="coordinator-mark"]').exists()).toBe(true)
    expect(rows[0]!.find('[data-testid="coordinator-mark"]').exists()).toBe(false)
  })

  it('leaves out the description area when it is empty', async () => {
    const { wrapper } = await mountFinance('/admin/finance/fund-groups/fg-3')
    const summary = wrapper.get('[data-testid="fund-group-summary"]')
    expect(summary.find('[data-testid="fund-group-description"]').exists()).toBe(false)
    expect(summary.text()).not.toContain('No description')
    expect(summary.text()).toContain('Meera Iyer')
    const annual = await mountFinance('/admin/finance/fund-groups/fg-1')
    expect(annual.wrapper.get('[data-testid="fund-group-description"]').text()).toBe(
      'Primary annual contribution drive.',
    )
  })

  it('returns to the list in the previously selected view', async () => {
    const { wrapper, router } = await mountFinance(URL)
    await wrapper.find('[data-testid="page-back"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/admin/finance/fund-groups?view=card')
  })

  it('adds a member through PUT and shows them after reload, offering only unassigned users', async () => {
    const update = vi.spyOn(fundGroupService, 'updateFundGroup')
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="add-member"]').trigger('click')
    const dialog = wrapper.findComponent(FundGroupMemberDialog)
    expect(dialog.props('mode')).toBe('add')
    // u2, u5, u6 and u7 belong to other fund groups
    expect(dialog.props('userOptions').map((o: { value: string }) => o.value)).toEqual(['u8', 'u9'])
    dialog.vm.$emit('update:form', { userId: 'u8', role: 'Member' })
    dialog.vm.$emit('save')
    await settle()
    expect(update).toHaveBeenCalledWith(
      'fg-1',
      expect.objectContaining({ selectedUsers: ['u1', 'u3', 'u4', 'u8'], coordinatorId: 'u4' }),
    )
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Member added.' }))
    expect(wrapper.text()).toContain('Divya Menon')
    expect(wrapper.findComponent(FundGroupMemberDialog).props('mode')).toBeNull()
  })

  it('shows the API message and refreshes the picker when the user joined another group meanwhile', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="add-member"]').trigger('click')
    // Another session adds u8 to Youth Wing before this one saves
    mockFundGroups.find((g) => g.id === 'fg-3')!.selectedUsers.push('u8')
    const dialog = wrapper.findComponent(FundGroupMemberDialog)
    dialog.vm.$emit('update:form', { userId: 'u8', role: 'Member' })
    dialog.vm.$emit('save')
    await settle()
    expect(wrapper.text()).toContain('Divya Menon already belongs to another fund group.')
    expect(dialog.props('userOptions').map((o: { value: string }) => o.value)).toEqual(['u9'])
  })

  it('says so when every user already belongs to a fund group', async () => {
    mockFundGroups.find((g) => g.id === 'fg-3')!.selectedUsers.push('u8', 'u9')
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="add-member"]').trigger('click')
    expect(wrapper.findComponent(FundGroupMemberDialog).props('userOptions')).toEqual([])
    expect(wrapper.text()).toContain('All users already belong to a fund group.')
  })

  it('requires a member before saving', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="add-member"]').trigger('click')
    wrapper.findComponent(FundGroupMemberDialog).vm.$emit('save')
    await settle()
    expect(wrapper.text()).toContain('Select a member.')
  })

  it('edits a member role, moving the coordinator', async () => {
    const { wrapper } = await mountFinance(URL)
    const rows = () => wrapper.findAll('[data-testid="fund-group-members"] .table-row')
    await wrapper.get('[data-testid="member-edit-u1"]').trigger('click')
    const dialog = wrapper.findComponent(FundGroupMemberDialog)
    expect(dialog.props()).toMatchObject({ mode: 'edit', memberName: 'Aarav Mehta' })
    dialog.vm.$emit('update:form', { userId: 'u1', role: 'Coordinator' })
    dialog.vm.$emit('save')
    await settle()
    expect(mockFundGroups[0]!.coordinatorId).toBe('u1')
    expect(rows()[0]!.find('[data-testid="coordinator-mark"]').exists()).toBe(true)

    await wrapper.get('[data-testid="member-edit-u1"]').trigger('click')
    wrapper.findComponent(FundGroupMemberDialog).vm.$emit('save')
    await settle()
    expect(mockFundGroups[0]!.coordinatorId).toBe('u1')
    await wrapper.get('[data-testid="member-edit-u1"]').trigger('click')
    wrapper
      .findComponent(FundGroupMemberDialog)
      .vm.$emit('update:form', { userId: 'u1', role: 'Member' })
    wrapper.findComponent(FundGroupMemberDialog).vm.$emit('save')
    await settle()
    // A group always needs a coordinator, so it can't be demoted without a replacement
    expect(wrapper.findComponent(FundGroupMemberDialog).props('error')).toBe(
      'A fund group needs a coordinator. Make another member the coordinator instead.',
    )
    expect(mockFundGroups[0]!.coordinatorId).toBe('u1')
  })

  it('shows a save error in the dialog and closes on cancel', async () => {
    vi.spyOn(fundGroupService, 'updateFundGroup').mockRejectedValueOnce(new Error('Offline'))
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="add-member"]').trigger('click')
    const dialog = wrapper.findComponent(FundGroupMemberDialog)
    dialog.vm.$emit('update:form', { userId: 'u5', role: 'Member' })
    dialog.vm.$emit('save')
    await settle()
    expect(dialog.props('error')).toBe('Offline')
    dialog.vm.$emit('close')
    await settle()
    expect(wrapper.findComponent(FundGroupMemberDialog).props('mode')).toBeNull()
  })

  it('hides Add Member and Edit without update permission', async () => {
    financePerms.update = false
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.find('[data-testid="add-member"]').exists()).toBe(false)
    expect(buttonsBy(wrapper, 'data-testid')).not.toContain('member-edit-u1')
    expect(buttonsBy(wrapper, 'data-testid')).toContain('member-delete-u1')
  })

  it('shows only History in the row menu without update or delete permission', async () => {
    Object.assign(financePerms, { update: false, delete: false })
    const { wrapper } = await mountFinance(URL)
    const row = wrapper.findAll('[data-testid="fund-group-members"] .table-row')[0]!
    expect(row.findAll('.action-menu button').map((b) => b.text())).toEqual(['History'])
  })

  const confirmDialog = (wrapper: Awaited<ReturnType<typeof mountFinance>>['wrapper']) =>
    wrapper.findComponent({ name: 'ConfirmDialog' })

  it('removes a member after confirmation, freeing them for another group', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.get('[data-testid="member-delete-u3"]').trigger('click')
    expect(confirmDialog(wrapper).props()).toMatchObject({
      visible: true,
      message: 'Remove Rohit Patel from Annual Fund?',
    })
    confirmDialog(wrapper).vm.$emit('confirm')
    await settle()
    expect(mockFundGroups[0]!.selectedUsers).toEqual(['u1', 'u4'])
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'Member removed.' }))
    const names = wrapper
      .findAll('[data-testid="fund-group-members"] .table-row')
      .map((r) => r.find('.cell-name').text())
    expect(names).toEqual(['Aarav Mehta', 'Asha Nair'])
    await wrapper.find('[data-testid="add-member"]').trigger('click')
    const options = wrapper.findComponent(FundGroupMemberDialog).props('userOptions')
    expect(options.map((o: { value: string }) => o.value)).toContain('u3')
  })

  it('keeps the member when the confirmation is cancelled', async () => {
    const update = vi.spyOn(fundGroupService, 'updateFundGroup')
    const { wrapper } = await mountFinance(URL)
    await wrapper.get('[data-testid="member-delete-u3"]').trigger('click')
    confirmDialog(wrapper).vm.$emit('update:visible', false)
    await settle()
    expect(confirmDialog(wrapper).props('visible')).toBe(false)
    expect(update).not.toHaveBeenCalled()
    expect(mockFundGroups[0]!.selectedUsers).toEqual(['u1', 'u3', 'u4'])
  })

  it('disables Delete for the coordinator', async () => {
    const { wrapper } = await mountFinance(URL)
    const del = wrapper.get('[data-testid="member-delete-u4"]')
    expect(del.attributes('disabled')).toBeDefined()
    expect(del.attributes('title')).toBe('Make another member the coordinator first.')
  })

  it('shows an error toast and keeps the member when removing fails', async () => {
    vi.spyOn(fundGroupService, 'updateFundGroup').mockRejectedValueOnce(new Error('Offline'))
    const { wrapper } = await mountFinance(URL)
    await wrapper.get('[data-testid="member-delete-u3"]').trigger('click')
    confirmDialog(wrapper).vm.$emit('confirm')
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'Offline' }),
    )
    expect(wrapper.text()).toContain('Rohit Patel')
  })

  it("opens the fund group's history from a member row", async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.get('[data-testid="member-history-u3"]').trigger('click')
    await settle()
    const drawer = wrapper.get('.history-drawer')
    expect(drawer.attributes('data-title')).toBe('Annual Fund')
    expect(drawer.findAll('.history-entry').map((e) => e.text())).toEqual([
      'Added member Asha Nair',
      'Created fund group Annual Fund',
    ])
  })

  it('shows Fund group not found with Back for a 404', async () => {
    const { wrapper, router } = await mountFinance('/admin/finance/fund-groups/missing')
    expect(wrapper.find('[data-testid="fund-group-not-found"]').text()).toContain(
      'Fund group not found',
    )
    await wrapper.find('[data-testid="fund-group-not-found"] button').trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/admin/finance/fund-groups?view=table')
  })

  it('shows other load errors with Retry', async () => {
    vi.spyOn(fundGroupService, 'getFundGroup').mockRejectedValueOnce(new Error('Server down'))
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.find('[data-testid="fund-group-error"]').text()).toContain('Server down')
    await wrapper.find('[data-testid="fund-group-error"] button').trigger('click')
    await settle()
    expect(wrapper.find('h1').text()).toBe('Annual Fund')
  })
})
