import { describe, it, expect, vi, beforeEach, type MockInstance } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import RequestListView from './RequestListView.vue'
import { LIST_STUBS } from './listSpecStubs'
import { REQUEST_STATUS_TABS } from '@/modules/request-management/utils/statusTabs'
import { requestService } from '@/modules/request-management/services/requestService'
import { requestTypeService } from '@/modules/request-types/services/requestTypeService'
import { approvalService } from '@/modules/request-management/services/approvalService'
import {
  NO_PRESIDENT_MESSAGE,
  TYPES_AND_COMMITTEE_REQUIRED_NOTE,
  TYPES_REQUIRED_NOTE,
  VERIFY_FAILED_MESSAGE,
} from '@/modules/request-management/composables/useRequestEligibility'
import { flushPromises, makeHttpError, makeRequest } from '@/test/requestFactories'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

const mockUserRoles = ref<string[]>(['Admin'])
vi.mock('@/core/permissions/permissionStore', () => ({
  usePermissionStore: () => ({
    get userRoles() {
      return mockUserRoles.value
    },
  }),
}))

const mockCanCreate = ref(true)
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({ canCreate: mockCanCreate }),
}))

const mockAddToast = vi.fn()
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({ add: mockAddToast }),
}))

const rows = [
  makeRequest({ id: '101', title: 'Fest Budget Request', currentApproverName: 'President' }),
  makeRequest({
    id: '105',
    title: 'Disaster Relief Contribution',
    status: 'Approved',
    currentApproverName: 'Completed',
  }),
]

const requestTypes = (...active: boolean[]) =>
  ({
    items: active.map((isActive, id) => ({ id, name: `Type ${id}`, isActive })),
    totalRecords: active.length,
  }) as unknown as Awaited<ReturnType<typeof requestTypeService.list>>

const firstPage = (filterMap = {}) => ({ pageNumber: 1, pageSize: 10, filterMap })

describe('RequestListView.vue', () => {
  let getMyRequests: MockInstance<typeof requestService.getMyRequests>

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
    mockUserRoles.value = ['Admin']
    mockPush.mockReset()
    mockAddToast.mockReset()
    vi.spyOn(requestTypeService, 'list').mockResolvedValue(requestTypes(true))
    getMyRequests = vi
      .spyOn(requestService, 'getMyRequests')
      .mockResolvedValue({ items: rows, totalRecords: 25 })
    mockRequirements()
  })

  const flow = {
    stageName: 'Committee President',
    president: { userId: 1, name: 'Pat', email: 'pat@example.com', department: '' },
  }

  function mockRequirements({ president = true, types = true } = {}) {
    vi.spyOn(requestService, 'getDefaultFlow').mockResolvedValue(president ? flow : null)
    vi.spyOn(requestTypeService, 'list').mockResolvedValue({
      items: types ? [{ id: '1', name: 'Fund', isActive: true }] : [],
      totalRecords: types ? 1 : 0,
    } as Awaited<ReturnType<typeof requestTypeService.list>>)
  }

  async function createWrapper() {
    const wrapper = mount(RequestListView, {
      global: { plugins: [PrimeVue], stubs: LIST_STUBS },
    })
    await flushPromises()
    return wrapper
  }

  it('loads the first page and renders the table with the API total', async () => {
    const wrapper = await createWrapper()

    expect(getMyRequests).toHaveBeenCalledTimes(1)
    expect(getMyRequests).toHaveBeenCalledWith(firstPage())
    expect(wrapper.find('h1').text()).toBe('Requests')
    expect(wrapper.text()).toContain('Fest Budget Request')
    const table = wrapper.findComponent({ name: 'BaseTable' })
    expect(table.props('totalRecords')).toBe(25)
    expect(table.props('lazy')).toBe(true)
  })

  it('declares no sortable columns, since the API defines no sorting', async () => {
    const wrapper = await createWrapper()
    const columns = wrapper.findComponent({ name: 'BaseTable' }).props('columns') as {
      sortable: boolean
    }[]
    expect(columns.every((c) => c.sortable === false)).toBe(true)
  })

  it('requests the next page from the table with the active filters', async () => {
    const wrapper = await createWrapper()
    await wrapper.find('[data-testid="filter-status-approved"]').trigger('click')
    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Approved')
    await flushPromises()
    getMyRequests.mockClear()

    wrapper.findComponent({ name: 'BaseTable' }).vm.$emit('lazy:load', { first: 10, rows: 10 })
    await flushPromises()

    expect(getMyRequests).toHaveBeenCalledWith({
      pageNumber: 2,
      pageSize: 10,
      filterMap: { status: 'Approved' },
    })
  })

  it('does not re-request the page the table announces when it mounts', async () => {
    const wrapper = await createWrapper()
    getMyRequests.mockClear()
    wrapper.findComponent({ name: 'BaseTable' }).vm.$emit('lazy:load', { first: 0, rows: 10 })
    await flushPromises()
    expect(getMyRequests).not.toHaveBeenCalled()
  })

  it('changes the page size from the table', async () => {
    const wrapper = await createWrapper()
    wrapper.findComponent({ name: 'BaseTable' }).vm.$emit('lazy:load', { first: 0, rows: 20 })
    await flushPromises()
    expect(getMyRequests).toHaveBeenLastCalledWith({ pageNumber: 1, pageSize: 20, filterMap: {} })
  })

  it('sends the status filter to the API and returns to the first page', async () => {
    const wrapper = await createWrapper()
    wrapper.findComponent({ name: 'BaseTable' }).vm.$emit('lazy:load', { first: 10, rows: 10 })
    await flushPromises()

    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'ConcernRaised')
    await flushPromises()

    expect(getMyRequests).toHaveBeenLastCalledWith(firstPage({ status: 'ConcernRaised' }))
  })

  it('sends a submitted search to the API, not each keystroke', async () => {
    const wrapper = await createWrapper()
    getMyRequests.mockClear()
    const input = wrapper.find('[data-testid="request-search-input"]')

    await input.setValue(' relief ')
    await flushPromises()
    expect(getMyRequests).not.toHaveBeenCalled()

    await wrapper.find('form[role="search"]').trigger('submit')
    await flushPromises()
    expect(getMyRequests).toHaveBeenCalledWith(firstPage({ search: 'relief' }))
  })

  it('filters by requester within the loaded rows', async () => {
    const other = makeRequest({ id: '200', title: 'Other', createdBy: 'Sam' })
    getMyRequests.mockResolvedValue({ items: [...rows, other], totalRecords: 3 })
    const wrapper = await createWrapper()
    getMyRequests.mockClear()

    const select = wrapper.findComponent({ name: 'AppSelect' })
    expect(select.props('options')).toEqual([
      { label: 'All Requesters', value: 'All' },
      { label: 'Alex Morgan', value: 'Alex Morgan' },
      { label: 'Sam', value: 'Sam' },
    ])
    select.vm.$emit('update:modelValue', 'Sam')
    await flushPromises()

    expect(wrapper.text()).toContain('Other')
    expect(wrapper.text()).not.toContain('Fest Budget Request')
    expect(getMyRequests).not.toHaveBeenCalled()
  })

  it('clicking a table row or the menu View action navigates to request detail', async () => {
    const wrapper = await createWrapper()

    await wrapper.find('[data-testid="table-row-101"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/requests/101')

    mockPush.mockReset()
    await wrapper.find('[data-testid="actions-req-101-view"]').trigger('click')
    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith('/requests/101')
  })

  it('shows no Current Approver column and keeps the row action menu', async () => {
    const wrapper = await createWrapper()
    const columns = wrapper.findComponent({ name: 'BaseTable' }).props('columns') as {
      label: string
    }[]
    expect(columns.map((c) => c.label)).toEqual([
      'Request Title',
      'Requested By',
      'Submitted Date',
      'Status',
    ])
    expect(wrapper.findAllComponents({ name: 'RecordActionMenu' })).toHaveLength(2)
  })

  it('uses the shared ViewModeToggle and status tabs', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.findComponent({ name: 'ViewModeToggle' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AppTabList' }).props('tabs')).toBe(REQUEST_STATUS_TABS)
  })

  it('toggles between Table View and Card View using the same page of rows', async () => {
    const wrapper = await createWrapper()
    getMyRequests.mockClear()

    await wrapper.find('[data-testid="view-mode-card"]').trigger('click')
    expect(wrapper.find('[data-testid="requests-card-grid"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="requests-table-wrapper"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="request-card-101"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="request-card-105"]').exists()).toBe(true)

    await wrapper.find('[data-testid="view-mode-table"]').trigger('click')
    expect(wrapper.find('[data-testid="requests-table-wrapper"]').exists()).toBe(true)
    expect(getMyRequests).not.toHaveBeenCalled()
  })

  describe('card view', () => {
    async function createCardWrapper() {
      const wrapper = await createWrapper()
      await wrapper.find('[data-testid="view-mode-card"]').trigger('click')
      return wrapper
    }

    const card = (wrapper: Awaited<ReturnType<typeof createWrapper>>, id: string) =>
      wrapper.find(`[data-testid="request-card-${id}"]`)

    it('renders each request with the shared AppCard inside the shared grid', async () => {
      const wrapper = await createCardWrapper()
      const grid = wrapper.findComponent({ name: 'AppCardGrid' })
      expect(grid.exists()).toBe(true)
      expect(grid.findAllComponents({ name: 'AppCard' })).toHaveLength(2)
    })

    it('shows the title, status badge, plain-text description and meta', async () => {
      const wrapper = await createCardWrapper()
      const first = card(wrapper, '101')
      expect(first.find('[data-testid="request-card-title"]').text()).toBe('Fest Budget Request')
      const status = first.find('[data-testid="request-card-status"]')
      expect(status.text()).toBe('Pending')
      expect(status.attributes('data-tone')).toBe('brand')
      expect(first.find('[data-testid="request-card-description"]').text()).toBe(
        'Stage 2 Description',
      )
      expect(first.find('[data-testid="request-card-meta-createdBy"]').text()).toContain(
        'Alex Morgan',
      )
      expect(first.find('[data-testid="request-card-meta-createdAt"]').text()).toContain(
        'Oct 18, 2026',
      )
      expect(first.find('[data-testid="request-card-meta-currentApprover"]').text()).toContain(
        'President',
      )
      expect(first.find('[data-testid="request-card-avatar-icon"]').classes()).toContain(
        'pi-file-edit',
      )
      expect(card(wrapper, '105').find('[data-testid="request-card-status"]').text()).toBe(
        'Approved',
      )
    })

    it('navigates to request detail exactly once per card activation', async () => {
      const wrapper = await createCardWrapper()
      const button = card(wrapper, '101').find('[data-testid="request-card-button"]')

      await button.trigger('click')
      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/requests/101')

      mockPush.mockReset()
      await button.trigger('keydown', { key: 'Enter' })
      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/requests/101')
    })

    it('offers the same View, Edit and Delete menu as the table row', async () => {
      const wrapper = await createCardWrapper()
      const menu = card(wrapper, '101').findComponent({ name: 'RecordActionMenu' })
      expect(menu.props()).toMatchObject({
        title: 'Actions for Fest Budget Request',
        canView: true,
        canUpdate: true,
        canDelete: true,
      })

      await wrapper.find('[data-testid="actions-req-card-101-view"]').trigger('click')
      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/requests/101')
    })

    it.each(['edit', 'delete'])(
      'shows the coming soon toast for the card %s action without navigating',
      async (action) => {
        const wrapper = await createCardWrapper()
        await wrapper.find(`[data-testid="actions-req-card-101-${action}"]`).trigger('click')
        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ severity: 'info', summary: 'Coming soon' }),
        )
        expect(mockPush).not.toHaveBeenCalled()
      },
    )

    it('shows card skeletons while the list is loading', async () => {
      let resolve!: (value: { items: typeof rows; totalRecords: number }) => void
      const wrapper = await createCardWrapper()
      getMyRequests.mockImplementation(() => new Promise((r) => (resolve = r)))
      await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Approved')
      await flushPromises()

      expect(wrapper.findAll('[data-testid="app-card-skeleton"]')).toHaveLength(3)
      expect(wrapper.find('[data-testid="empty-requests-state"]').exists()).toBe(false)

      resolve({ items: rows, totalRecords: 2 })
      await flushPromises()
      expect(wrapper.find('[data-testid="app-card-skeleton"]').exists()).toBe(false)
      expect(card(wrapper, '101').exists()).toBe(true)
    })
  })

  it('hides the search and requester filter for non-admin users', async () => {
    mockUserRoles.value = ['Normal User']
    const wrapper = await createWrapper()
    expect(wrapper.find('#request-search-input').exists()).toBe(false)
    expect(wrapper.find('[data-testid="filter-requester-select"]').exists()).toBe(false)
  })

  it('hides the search and requester filter when there are no requests', async () => {
    getMyRequests.mockResolvedValue({ items: [], totalRecords: 0 })
    const wrapper = await createWrapper()
    expect(wrapper.find('#request-search-input').exists()).toBe(false)
    expect(wrapper.find('[data-testid="filter-requester-select"]').exists()).toBe(false)
  })

  it('keeps the search and requester filter when a status tab has no requests', async () => {
    const wrapper = await createWrapper()
    getMyRequests.mockResolvedValue({ items: [], totalRecords: 0 })
    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Approved')
    await flushPromises()
    expect(wrapper.find('#request-search-input').exists()).toBe(true)
    expect(wrapper.find('[data-testid="filter-requester-select"]').exists()).toBe(true)
  })

  const createButton = (wrapper: Awaited<ReturnType<typeof createWrapper>>) =>
    wrapper.find('[data-testid="create-request-btn"]')

  it('enables New Request when a President and request types exist', async () => {
    const wrapper = await createWrapper()
    expect(createButton(wrapper).attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[data-testid="request-eligibility-note"]').exists()).toBe(false)
  })

  it('disables New Request with a note when there is no President', async () => {
    mockRequirements({ president: false, types: true })
    const wrapper = await createWrapper()
    expect(createButton(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="request-eligibility-note"]').text()).toContain(
      NO_PRESIDENT_MESSAGE,
    )
  })

  it.each([
    [true, 'only request types are missing'],
    [false, 'a President and request types are missing'],
  ])('shows a single note when %s', async (president) => {
    mockRequirements({ president, types: false })
    const wrapper = await createWrapper()
    expect(createButton(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-testid="request-eligibility-note"]').exists()).toBe(false)
    const notes = wrapper.findAll('[data-testid="no-request-types-note"]')
    expect(notes).toHaveLength(1)
    expect(notes[0].text()).toBe(
      president ? TYPES_REQUIRED_NOTE : TYPES_AND_COMMITTEE_REQUIRED_NOTE,
    )
  })

  it('disables New Request when the requirements cannot be verified', async () => {
    vi.spyOn(requestService, 'getDefaultFlow').mockRejectedValue(makeHttpError(500, 'Down'))
    const wrapper = await createWrapper()
    expect(createButton(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain(VERIFY_FAILED_MESSAGE)
  })

  it('hides the New Request button without create permission', async () => {
    mockCanCreate.value = false
    const wrapper = mount(RequestListView, {
      global: { plugins: [PrimeVue], stubs: LIST_STUBS },
    })
    await flushPromises()
    expect(wrapper.find('[data-testid="create-request-btn"]').exists()).toBe(false)
    mockCanCreate.value = true
  })

  it('shows the shared no-data state without a create action when no requests exist', async () => {
    getMyRequests.mockResolvedValue({ items: [], totalRecords: 0 })
    const wrapper = await createWrapper()

    expect(wrapper.find('[data-testid="empty-requests-state"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="requests-error-state"]').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'NoData' }).text()).toBe('No records found')
    expect(wrapper.find('[data-testid="empty-create-request-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="create-request-btn"]').exists()).toBe(true)
  })

  it('disables the status tabs except All only when no requests exist', async () => {
    const disabledTabs = (wrapper: Awaited<ReturnType<typeof createWrapper>>) =>
      REQUEST_STATUS_TABS.filter(
        (tab) => wrapper.get(`[data-testid="${tab.testId}"]`).attributes('disabled') !== undefined,
      ).map((tab) => tab.value)
    expect(disabledTabs(await createWrapper())).toEqual([])
    setActivePinia(createPinia())
    getMyRequests.mockResolvedValue({ items: [], totalRecords: 0 })
    expect(disabledTabs(await createWrapper())).toEqual([
      'Pending',
      'ConcernRaised',
      'Approved',
      'Cancelled',
    ])
  })

  it('hides search and requester and disables the toggle when no requests exist', async () => {
    getMyRequests.mockResolvedValue({ items: [], totalRecords: 0 })
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="request-search-input"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="filter-requester-select"]').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'ViewModeToggle' }).props('disabled')).toBe(true)
    // The first request can still be created
    expect(wrapper.find('[data-testid="create-request-btn"]').attributes('disabled')).toBe(
      undefined,
    )
    expect(wrapper.find('[data-testid="no-request-types-note"]').exists()).toBe(false)
  })

  it('keeps the toolbar when only the chosen status has no requests', async () => {
    const wrapper = await createWrapper()
    getMyRequests.mockResolvedValue({ items: [], totalRecords: 0 })
    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Approved')
    await flushPromises()
    expect(wrapper.find('[data-testid="empty-requests-state"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="request-search-input"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ViewModeToggle' }).props('disabled')).toBe(false)
  })

  it.each([
    ['no request types exist', []],
    ['every request type is inactive', [false, false]],
  ])('disables New Request with a message when %s', async (_case, active) => {
    vi.mocked(requestTypeService.list).mockResolvedValue(requestTypes(...active))
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="create-request-btn"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="no-request-types-note"]').text()).toBe(
      'An active request type is required to create a request.',
    )
  })

  it('leaves New Request enabled when the request types cannot be loaded', async () => {
    vi.mocked(requestTypeService.list).mockRejectedValue(new Error('Down'))
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="create-request-btn"]').attributes('disabled')).toBe(
      undefined,
    )
    expect(wrapper.find('[data-testid="no-request-types-note"]').exists()).toBe(false)
  })

  it('shows an error with Retry instead of the empty state when the load fails', async () => {
    getMyRequests.mockRejectedValueOnce(makeHttpError(500, 'Service unavailable'))
    const wrapper = await createWrapper()

    const errorState = wrapper.find('[data-testid="requests-error-state"]')
    expect(errorState.text()).toContain('Service unavailable')
    expect(wrapper.find('[data-testid="empty-requests-state"]').exists()).toBe(false)

    getMyRequests.mockResolvedValueOnce({ items: rows, totalRecords: 2 })
    await wrapper.find('[data-testid="requests-error-state-retry"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="requests-error-state"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Fest Budget Request')
  })

  it('shows only the newer rows when an earlier response arrives late', async () => {
    let resolveFirst!: (value: { items: typeof rows; totalRecords: number }) => void
    const wrapper = await createWrapper()
    getMyRequests
      .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce({ items: [makeRequest({ id: '2', title: 'Newer' })], totalRecords: 1 })

    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Pending')
    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Approved')
    await flushPromises()
    resolveFirst({ items: [makeRequest({ id: '1', title: 'Older' })], totalRecords: 1 })
    await flushPromises()

    expect(wrapper.text()).toContain('Newer')
    expect(wrapper.text()).not.toContain('Older')
  })

  describe('Edit and Delete allowed by the API', () => {
    const owned = rows.map((r) => ({ ...r, canEdit: true, canDelete: true }))
    type Wrapper = Awaited<ReturnType<typeof createWrapper>>
    const dialog = (wrapper: Wrapper) => wrapper.findComponent({ name: 'ConfirmDialog' })

    async function openView(view: 'table' | 'card', items = owned, totalRecords = 25) {
      getMyRequests.mockResolvedValue({ items, totalRecords })
      const wrapper = await createWrapper()
      if (view === 'card') await wrapper.find('[data-testid="view-mode-card"]').trigger('click')
      return wrapper
    }
    const menuId = (view: string) => (view === 'card' ? 'actions-req-card-101' : 'actions-req-101')
    const choose = async (wrapper: Wrapper, view: string, action: string) => {
      await wrapper.find(`[data-testid="${menuId(view)}-${action}"]`).trigger('click')
      await flushPromises()
    }
    const confirmDelete = async (wrapper: Wrapper, view = 'table') => {
      await choose(wrapper, view, 'delete')
      dialog(wrapper).vm.$emit('confirm')
      await flushPromises()
    }

    describe.each(['table', 'card'] as const)('in %s view', (view) => {
      it('hides Edit and Delete when disallowed', async () => {
        const denied = rows.map((r) => ({ ...r, canEdit: false, canDelete: false }))
        const wrapper = await openView(view, denied)
        // A table whose rows only offer View drops the actions column; the row click opens details
        expect(wrapper.find(`[data-testid="${menuId(view)}-view"]`).exists()).toBe(view === 'card')
        expect(wrapper.find(`[data-testid="${menuId(view)}-edit"]`).exists()).toBe(false)
        expect(wrapper.find(`[data-testid="${menuId(view)}-delete"]`).exists()).toBe(false)
      })

      it('opens the edit screen', async () => {
        const wrapper = await openView(view)
        await choose(wrapper, view, 'edit')
        expect(mockPush).toHaveBeenCalledWith('/requests/101/edit')
      })

      it('deletes after confirmation and reloads the same search, filter and page', async () => {
        const remove = vi.spyOn(requestService, 'deleteRequest').mockResolvedValue()
        const wrapper = await openView(view)
        await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Pending')
        await flushPromises()
        getMyRequests.mockClear()
        getMyRequests.mockResolvedValue({ items: [owned[1]!], totalRecords: 1 })
        await confirmDelete(wrapper, view)

        expect(remove).toHaveBeenCalledWith('101')
        expect(getMyRequests).toHaveBeenCalledTimes(1)
        expect(getMyRequests).toHaveBeenCalledWith(firstPage({ status: 'Pending' }))
        expect(wrapper.text()).not.toContain('Fest Budget Request')
        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ detail: 'Request deleted successfully' }),
        )
      })

      it('sends nothing when the confirmation is dismissed', async () => {
        const remove = vi.spyOn(requestService, 'deleteRequest')
        const wrapper = await openView(view)
        await choose(wrapper, view, 'delete')
        expect(dialog(wrapper).props('visible')).toBe(true)
        getMyRequests.mockClear()
        dialog(wrapper).vm.$emit('cancel')
        await flushPromises()

        expect(dialog(wrapper).props('visible')).toBe(false)
        expect(remove).not.toHaveBeenCalled()
        expect(getMyRequests).not.toHaveBeenCalled()
      })
    })

    it.each([
      [500, 0],
      [403, 1],
      [404, 1],
    ])('shows the API message on HTTP %i', async (status, reloads) => {
      vi.spyOn(requestService, 'deleteRequest').mockRejectedValue(makeHttpError(status, 'Nope'))
      const wrapper = await openView('table')
      getMyRequests.mockClear()
      await confirmDelete(wrapper)

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'error', detail: 'Nope' }),
      )
      expect(dialog(wrapper).props('visible')).toBe(false)
      expect(getMyRequests).toHaveBeenCalledTimes(reloads)
    })

    it.each([2, 3])('steps back when the last item on page %i is deleted', async (page) => {
      vi.spyOn(requestService, 'deleteRequest').mockResolvedValue()
      const wrapper = await openView('table')
      const table = () => wrapper.findComponent({ name: 'BaseTable' })
      getMyRequests.mockResolvedValue({ items: [owned[0]!], totalRecords: page * 10 - 9 })
      table().vm.$emit('lazy:load', { first: (page - 1) * 10, rows: 10 })
      await flushPromises()
      getMyRequests.mockClear()
      getMyRequests
        .mockResolvedValueOnce({ items: [], totalRecords: (page - 1) * 10 })
        .mockResolvedValueOnce({ items: owned, totalRecords: (page - 1) * 10 })
      await confirmDelete(wrapper)

      expect(getMyRequests.mock.calls.map(([q]) => q.pageNumber)).toEqual([page, page - 1])
      expect(wrapper.find('[data-testid="empty-requests-state"]').exists()).toBe(false)
      expect(table().props('initialFirst')).toBe((page - 2) * 10)
    })
  })

  describe('Edit and Delete while the API sends no flags', () => {
    it('lists View, Edit, and Delete in the shared row action menu', async () => {
      const wrapper = await createWrapper()
      const menus = wrapper.findAllComponents({ name: 'RecordActionMenu' })
      expect(menus).toHaveLength(2)
      expect(menus[0]!.props()).toMatchObject({
        title: 'Actions for Fest Budget Request',
        canView: true,
        canUpdate: true,
        canDelete: true,
      })
      expect(menus[0]!.props('canViewHistory')).toBeFalsy()
      for (const id of ['101', '105']) {
        for (const action of ['view', 'edit', 'delete']) {
          expect(wrapper.find(`[data-testid="actions-req-${id}-${action}"]`).exists()).toBe(true)
        }
      }
    })

    it.each(['edit', 'delete'])(
      'shows a coming soon toast for %s, staying on the list with no API request',
      async (action) => {
        const wrapper = await createWrapper()
        getMyRequests.mockClear()
        const apiCalls = [
          ...Object.keys(requestService).map((k) =>
            vi.spyOn(requestService, k as keyof typeof requestService),
          ),
          ...Object.keys(approvalService).map((k) =>
            vi.spyOn(approvalService, k as keyof typeof approvalService),
          ),
        ]

        await wrapper.find(`[data-testid="actions-req-101-${action}"]`).trigger('click')
        await flushPromises()

        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ severity: 'info', summary: 'Coming soon' }),
        )
        expect(mockPush).not.toHaveBeenCalled()
        apiCalls.forEach((spy) => expect(spy).not.toHaveBeenCalled())
      },
    )
  })
})
