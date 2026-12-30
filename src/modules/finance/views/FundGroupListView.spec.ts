import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buttonsBy, financePerms, mountFinance, settle } from '../test/financeTestHarness'
import { fundGroupService } from '../services/fundGroupService'
import { mockFundGroups, resetMockFundGroups } from '@/mocks/fixtures/fundGroup.fixture'
import { resetMockFundCollections } from '@/mocks/fixtures/voluntaryContribution.fixture'
import FundGroupForm from '../components/FundGroupForm.vue'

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

const URL = '/admin/finance/fund-groups'

describe('FundGroupListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(financePerms, { create: true, update: true, delete: true })
    resetMockFundGroups()
    resetMockFundCollections()
  })

  it('lists every group in Table View with the spec columns and actions', async () => {
    const { wrapper, router } = await mountFinance(URL)
    expect(router.currentRoute.value.query).toEqual({ view: 'table' })
    const rows = wrapper.findAll('.table-row')
    expect(rows).toHaveLength(3)
    expect(rows[0]!.find('.cell-name').text()).toBe('Annual Fund')
    expect(rows[0]!.find('.cell-members').text()).toBe('3')
    expect(rows[0]!.find('.cell-coordinator').text()).toBe('Asha Nair')
    expect(rows[2]!.find('.cell-description').text()).toBe('—')
    expect(rows[2]!.find('.cell-coordinator').text()).toBe('Meera Iyer')
    expect(buttonsBy(rows[0]!, 'data-action')).toEqual(['View', 'Edit', 'History', 'Delete'])
    expect(wrapper.find('h1').text()).toBe('Fund Groups')
    expect(wrapper.find('[data-testid="create-fund-group"]').exists()).toBe(true)
  })

  it('shows the same groups and actions as cards in Card View', async () => {
    const { wrapper, router } = await mountFinance(`${URL}?view=card`)
    const cards = wrapper.findAll('[data-testid$="-title"]')
    expect(cards.map((c) => c.text())).toEqual(['Annual Fund', 'Emergency Relief', 'Youth Wing'])
    expect(wrapper.find('[data-testid="fund-group-fg-3-description"]').text()).toBe(
      'No description',
    )
    expect(wrapper.find('[data-testid="fund-group-fg-1-meta-coordinator"]').text()).toContain(
      'Asha Nair',
    )
    expect(buttonsBy(wrapper.find('[data-testid="fund-groups-cards"]'), 'data-action')).toEqual(
      Array(3).fill(['View', 'Edit', 'History', 'Delete']).flat(),
    )
    await wrapper.find('[data-testid="fund-group-fg-1-button"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/admin/finance/fund-groups/fg-1?view=card')
  })

  it('puts the toggle immediately before Create Fund Group, or alone without it', async () => {
    const ids = (wrapper: VueWrapper) =>
      wrapper
        .get('[data-testid="listing-actions"]')
        .findAll('[data-testid]')
        .map((el) => el.attributes('data-testid'))
        .filter((id) => id === 'create-fund-group' || id === 'view-mode-table')
    const { wrapper } = await mountFinance(URL)
    expect(ids(wrapper)).toEqual(['view-mode-table', 'create-fund-group'])
    financePerms.create = false
    const readOnly = await mountFinance(URL)
    expect(ids(readOnly.wrapper)).toEqual(['view-mode-table'])
  })

  it('switches views through the toggle and keeps it in the URL', async () => {
    const { wrapper, router } = await mountFinance(URL)
    const card = wrapper.get<HTMLButtonElement>('[data-testid="view-mode-card"]')
    expect(card.element.disabled).toBe(false)
    await card.trigger('click')
    await settle()
    expect(router.currentRoute.value.query.view).toBe('card')
    expect(wrapper.find('[data-testid="fund-groups-cards"]').exists()).toBe(true)
  })

  it('follows Finance permissions in both views', async () => {
    Object.assign(financePerms, { create: false, update: true, delete: false })
    const table = await mountFinance(URL)
    expect(buttonsBy(table.wrapper.findAll('.table-row')[0]!, 'data-action')).toEqual([
      'View',
      'Edit',
      'History',
    ])
    expect(table.wrapper.find('[data-testid="create-fund-group"]').exists()).toBe(false)
    const cards = await mountFinance(`${URL}?view=card`)
    expect(
      buttonsBy(cards.wrapper.find('[data-testid="fund-groups-cards"]'), 'data-action'),
    ).not.toContain('Delete')
  })

  it('opens History in the shared drawer from a row or a card', async () => {
    const { wrapper } = await mountFinance(URL)
    const history = (wrapper: VueWrapper) =>
      wrapper.findAll('[data-action="History"]')[0]!.trigger('click')
    await history(wrapper)
    await settle()
    const drawer = wrapper.get('.history-drawer')
    expect(drawer.attributes('data-title')).toBe('Annual Fund')
    expect(drawer.findAll('.history-entry').map((e) => e.text())).toEqual([
      'Added member Asha Nair',
      'Created fund group Annual Fund',
    ])
    const cards = await mountFinance(`${URL}?view=card`)
    await history(cards.wrapper)
    await settle()
    expect(cards.wrapper.get('.history-drawer').attributes('data-title')).toBe('Annual Fund')
  })

  it('opens the detail with the current view from a row', async () => {
    const { wrapper, router } = await mountFinance(URL)
    await wrapper.findAll('.table-row')[1]!.trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/admin/finance/fund-groups/fg-2?view=table')
  })

  it('creates a group, then shows it after reload', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="create-fund-group"]').trigger('click')
    expect(wrapper.find('.dialog').attributes('data-header')).toBe('Create Fund Group')
    wrapper.findComponent(FundGroupForm).vm.$emit('submit', {
      name: 'Sports Fund',
      description: '',
      selectedUsers: ['u8', 'u9'],
      coordinatorId: 'u9',
    })
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Fund group created.' }),
    )
    expect(wrapper.find('.dialog').exists()).toBe(false)
    expect(wrapper.findAll('.table-row')).toHaveLength(4)
  })

  const formUsers = (wrapper: Awaited<ReturnType<typeof mountFinance>>['wrapper']) =>
    wrapper
      .findComponent(FundGroupForm)
      .props('users')
      .map((o: { value: string }) => o.value)

  it('offers only users in no fund group when creating', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="create-fund-group"]').trigger('click')
    expect(formUsers(wrapper)).toEqual(['u8', 'u9'])
  })

  it("keeps the edited group's own members selectable", async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.findAll('.table-row')[0]!.find('[data-action="Edit"]').trigger('click')
    expect(formUsers(wrapper)).toEqual(['u1', 'u3', 'u4', 'u8', 'u9'])
  })

  it('shows a taken member under Select Users and refreshes the picker', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="create-fund-group"]').trigger('click')
    // Another session adds u8 to Youth Wing before this one saves
    mockFundGroups.find((g) => g.id === 'fg-3')!.selectedUsers.push('u8')
    wrapper.findComponent(FundGroupForm).vm.$emit('submit', {
      name: 'Sports Fund',
      description: '',
      selectedUsers: ['u8'],
      coordinatorId: 'u8',
    })
    await settle()
    expect(wrapper.find('.dialog').exists()).toBe(true)
    expect(wrapper.text()).toContain('Divya Menon already belongs to another fund group.')
    expect(formUsers(wrapper)).toEqual(['u9'])
    expect(toastAdd).not.toHaveBeenCalled()
  })

  it('keeps the dialog open and shows a duplicate name under Name', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.find('[data-testid="create-fund-group"]').trigger('click')
    wrapper.findComponent(FundGroupForm).vm.$emit('submit', {
      name: 'annual fund',
      description: '',
      selectedUsers: ['u1'],
      coordinatorId: null,
    })
    await settle()
    expect(wrapper.find('.dialog').exists()).toBe(true)
    expect(wrapper.text()).toContain('A fund group with this name already exists.')
    expect(toastAdd).not.toHaveBeenCalled()
  })

  it('edits a group and shows the new values', async () => {
    const { wrapper } = await mountFinance(URL)
    await wrapper.findAll('.table-row')[0]!.find('[data-action="Edit"]').trigger('click')
    expect(wrapper.find('.dialog').attributes('data-header')).toBe('Edit Fund Group')
    wrapper.findComponent(FundGroupForm).vm.$emit('submit', {
      ...mockFundGroups[0]!,
      name: 'Annual Fund 2026',
    })
    await settle()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Fund group updated.' }),
    )
    expect(wrapper.findAll('.table-row')[0]!.find('.cell-name').text()).toBe('Annual Fund 2026')
  })

  it('deletes after confirmation, and keeps a group with recorded collections', async () => {
    const { wrapper } = await mountFinance(URL)
    const confirm = async () => {
      const dialog = wrapper.findComponent({ name: 'ConfirmDialog' })
      dialog.vm.$emit('confirm')
      await settle()
    }
    await wrapper.findAll('.table-row')[1]!.find('[data-action="Delete"]').trigger('click')
    await confirm()
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Fund group deleted.' }),
    )
    expect(wrapper.text()).not.toContain('Emergency Relief')

    await wrapper.findAll('.table-row')[0]!.find('[data-action="Delete"]').trigger('click')
    await confirm()
    expect(toastAdd).toHaveBeenLastCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'This fund group has recorded collections and cannot be deleted.',
      }),
    )
    expect(wrapper.text()).toContain('Annual Fund')
  })

  it('without any group shows No Data, hides search, disables the toggle and offers Create only in the header', async () => {
    mockFundGroups.splice(0)
    const createButtons = (wrapper: VueWrapper) =>
      wrapper.findAll('button').filter((b) => b.text() === 'Create Fund Group')
    const allowed = await mountFinance(URL)
    expect(allowed.wrapper.get('[data-testid="no-data"]').text()).toBe('No records found')
    expect(allowed.wrapper.find('[data-testid="listing-search"]').exists()).toBe(false)
    for (const mode of ['table', 'card'])
      expect(
        allowed.wrapper.get<HTMLButtonElement>(`[data-testid="view-mode-${mode}"]`).element
          .disabled,
      ).toBe(true)
    expect(createButtons(allowed.wrapper)).toHaveLength(1)
    expect(allowed.wrapper.find('[data-testid="create-fund-group"]').exists()).toBe(true)
    financePerms.create = false
    const denied = await mountFinance(URL)
    expect(denied.wrapper.find('[data-testid="no-data"]').exists()).toBe(true)
    expect(createButtons(denied.wrapper)).toHaveLength(0)
  })

  it.each([
    ['there are no users', [], true],
    ['only Super Admins exist', ['Super Admin', 'Normal User, SuperAdmin'], true],
    ['another user exists', ['Super Admin', 'Member'], false],
    ['a user has no role', [undefined], false],
  ])('Create when %s', async (_case, roles, disabled) => {
    const spy = vi
      .spyOn(fundGroupService, 'getUsers')
      .mockResolvedValue(
        roles.map((role, i) => ({ id: `x${i}`, name: `X${i}`, email: `x${i}@shraddha.com`, role })),
      )
    const { wrapper } = await mountFinance(URL)
    const button = wrapper.get<HTMLButtonElement>('[data-testid="create-fund-group"]')
    expect(button.element.disabled).toBe(disabled)
    const note = '[data-testid="no-users-note"]'
    expect(wrapper.find(note).exists()).toBe(disabled)
    if (disabled)
      expect(wrapper.get(note).text()).toBe('At least one user is required to create a fund group.')
    financePerms.create = false
    expect((await mountFinance(URL)).wrapper.find(note).exists()).toBe(false)
    spy.mockRestore()
  })

  it('does not count the Super Admin account, which the API returns without a role', async () => {
    const superAdmin = { id: '1', name: 'Super Admin', email: 'sa@shraddha.com', role: null }
    const member = { id: '2', name: 'Member', email: 'm@shraddha.com', role: null }
    const spy = vi.spyOn(fundGroupService, 'getUsers').mockResolvedValue([superAdmin])
    const createDisabled = (wrapper: VueWrapper) =>
      wrapper.get<HTMLButtonElement>('[data-testid="create-fund-group"]').element.disabled
    expect(createDisabled((await mountFinance(URL)).wrapper)).toBe(true)
    spy.mockResolvedValue([superAdmin, member])
    expect(createDisabled((await mountFinance(URL)).wrapper)).toBe(false)
    spy.mockRestore()
  })

  it('keeps search hidden until the first load finds groups, then through later loads', async () => {
    let finish: (groups: typeof mockFundGroups) => void = () => {}
    const spy = vi
      .spyOn(fundGroupService, 'getFundGroups')
      .mockImplementation(() => new Promise((resolve) => (finish = resolve)))
    const { wrapper } = await mountFinance(URL)
    const hasSearch = () => wrapper.find('[data-testid="listing-search"]').exists()
    const submit = async (value: string) => {
      await wrapper.get('input#fund-group-search').setValue(value)
      await wrapper.get('form[role="search"]').trigger('submit')
      await settle()
    }
    expect(hasSearch()).toBe(false)
    finish([...mockFundGroups])
    await settle()
    expect(hasSearch()).toBe(true)
    await submit('zzz')
    finish([])
    await settle()
    expect(hasSearch()).toBe(true)
    // Clearing a search without matches reloads from an empty list
    await submit('')
    expect(hasSearch()).toBe(true)
    finish([])
    await settle()
    expect(hasSearch()).toBe(false)
    spy.mockRestore()
  })

  it('shows the error state with Retry', async () => {
    const { fundGroupService } = await import('../services/fundGroupService')
    const spy = vi.spyOn(fundGroupService, 'getFundGroups').mockRejectedValueOnce(new Error('Down'))
    const { wrapper } = await mountFinance(URL)
    expect(wrapper.find('[data-testid="fund-groups-error"]').text()).toContain('Down')
    await wrapper.find('[data-testid="fund-groups-error-retry"]').trigger('click')
    await settle()
    expect(wrapper.findAll('.table-row')).toHaveLength(3)
    spy.mockRestore()
  })

  describe('search', () => {
    const searchFor = async (wrapper: VueWrapper, value: string) => {
      await wrapper.get('input#fund-group-search').setValue(value)
      await wrapper.get('form[role="search"]').trigger('submit')
      await settle()
    }
    const names = (wrapper: VueWrapper) =>
      wrapper.findAll('.table-row').map((row) => row.find('.cell-name').text())

    it('sits left of the toggle and Create, and filters by coordinator with replace', async () => {
      const spy = vi.spyOn(fundGroupService, 'getFundGroups')
      const { wrapper, router } = await mountFinance(URL)
      const replace = vi.spyOn(router, 'replace')
      expect(
        wrapper.get('[data-testid="listing-search"]').find('input').attributes('placeholder'),
      ).toBe('Search fund groups')
      await searchFor(wrapper, 'asha')
      expect(spy).toHaveBeenLastCalledWith('asha')
      expect(names(wrapper)).toEqual(['Annual Fund'])
      expect(router.currentRoute.value.query).toEqual({ view: 'table', search: 'asha' })
      expect(replace).toHaveBeenCalled()
    })

    it('is case-insensitive and trimmed', async () => {
      const spy = vi.spyOn(fundGroupService, 'getFundGroups')
      const { wrapper } = await mountFinance(URL)
      await searchFor(wrapper, '  RELIEF ')
      expect(spy).toHaveBeenLastCalledWith('RELIEF')
      expect(names(wrapper)).toEqual(['Emergency Relief'])
    })

    it('survives a view switch and the round trip to details', async () => {
      const { wrapper, router } = await mountFinance(`${URL}?search=fund`)
      expect(wrapper.get<HTMLInputElement>('input#fund-group-search').element.value).toBe('fund')
      expect(names(wrapper)).toEqual(['Annual Fund', 'Emergency Relief'])
      await wrapper.get('[data-testid="view-mode-card"]').trigger('click')
      await settle()
      expect(wrapper.findAll('[data-testid$="-title"]').map((t) => t.text())).toEqual([
        'Annual Fund',
        'Emergency Relief',
      ])
      await wrapper.get('[data-testid="fund-group-fg-1-button"]').trigger('click')
      await settle()
      expect(router.currentRoute.value.query).toEqual({ view: 'card', search: 'fund' })
      await wrapper.get('[data-testid="page-back"]').trigger('click')
      await settle()
      expect(router.currentRoute.value.query).toEqual({ view: 'card', search: 'fund' })
      expect(wrapper.get<HTMLInputElement>('input#fund-group-search').element.value).toBe('fund')
    })

    it('shows No matching fund groups, and Clear search restores the full list', async () => {
      const { wrapper, router } = await mountFinance(`${URL}?search=zzz`)
      const empty = wrapper.get('[data-testid="no-matching-fund-groups"]')
      expect(empty.text()).toContain('No matching fund groups')
      expect(empty.text()).not.toContain('Try a different search term.')
      expect(wrapper.text()).not.toContain('No records found')
      await empty
        .findAll('button')
        .find((b) => b.text() === 'Clear search')!
        .trigger('click')
      await settle()
      expect(router.currentRoute.value.query).toEqual({ view: 'table' })
      expect(names(wrapper)).toHaveLength(3)
      expect(wrapper.get<HTMLInputElement>('input#fund-group-search').element.value).toBe('')
    })

    it('requests the full list again when the box is cleared', async () => {
      const spy = vi.spyOn(fundGroupService, 'getFundGroups')
      const { wrapper, router } = await mountFinance(`${URL}?search=relief`)
      await searchFor(wrapper, '')
      expect(spy).toHaveBeenLastCalledWith('')
      expect(router.currentRoute.value.query.search).toBeUndefined()
    })
  })
})
