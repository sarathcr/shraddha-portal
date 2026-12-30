import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ApprovalListView from './ApprovalListView.vue'
import { useAuthStore } from '@/core/auth/authStore'
import { LIST_STUBS } from './listSpecStubs'
import { REQUEST_STATUS_TABS } from '@/modules/request-management/utils/statusTabs'
import { approvalService } from '@/modules/request-management/services/approvalService'
import { flushPromises, makeHttpError, makeRequest, makeStage } from '@/test/requestFactories'
import {
  MOCK_TREASURER_USER_ID,
  mockApproverUsers,
  resetMockRequests,
  resolveMockCaller,
} from '@/mocks/fixtures/request.fixture'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

const rows = [
  makeRequest({
    id: '102',
    title: 'Laptop Refresh',
    stages: [makeStage({ sequence: 2, title: 'HR Review', status: 'Active' })],
  }),
  makeRequest({
    id: '105',
    title: 'Relief Fund',
    status: 'Approved',
    createdBy: 'Sam',
    stages: [],
  }),
]

const firstPage = (filterMap = {}) => ({ pageNumber: 1, pageSize: 10, filterMap })

describe('ApprovalListView.vue', () => {
  let getAssigned: MockInstance<typeof approvalService.getAssignedApprovals>

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
    mockPush.mockReset()
    getAssigned = vi
      .spyOn(approvalService, 'getAssignedApprovals')
      .mockResolvedValue({ items: rows, totalRecords: 12 })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  async function createWrapper() {
    const wrapper = mount(ApprovalListView, {
      global: { plugins: [PrimeVue], stubs: LIST_STUBS },
    })
    await flushPromises()
    return wrapper
  }

  const select = (wrapper: Awaited<ReturnType<typeof createWrapper>>, testId: string) =>
    wrapper
      .findAllComponents({ name: 'AppSelect' })
      .find((s) => s.attributes('data-testid') === testId)!

  it('leaves out a concern on the signed-in user own request, but keeps those of others', async () => {
    useAuthStore().setUser({ email: 'User@shraddha.org' })
    getAssigned.mockResolvedValue({
      items: [
        makeRequest({ id: '1', title: 'My Concern', status: 'ConcernRaised' }),
        makeRequest({
          id: '2',
          title: 'Their Concern',
          status: 'ConcernRaised',
          creatorEmail: 'sam@shraddha.org',
        }),
      ],
      totalRecords: 2,
    })
    const wrapper = await createWrapper()

    expect(wrapper.text()).toContain('Their Concern')
    expect(wrapper.text()).not.toContain('My Concern')
  })

  it('loads the first assigned page and renders the table with the API total', async () => {
    const wrapper = await createWrapper()

    expect(getAssigned).toHaveBeenCalledTimes(1)
    expect(getAssigned).toHaveBeenCalledWith(firstPage())
    expect(wrapper.find('h1').text()).toBe('Approvals')
    expect(wrapper.text()).toContain('Laptop Refresh')
    expect(wrapper.findComponent({ name: 'BaseTable' }).props('totalRecords')).toBe(12)
  })

  it('lists a Fund Transfer request from Fund Collection like any other approval', async () => {
    getAssigned.mockResolvedValue({
      items: [
        makeRequest({
          id: '301',
          title: 'Fund Transfer – Youth Wing – August 2026',
          createdBy: 'Arun Kumar',
          creatorEmail: 'arun@shraddha.org',
        }),
      ],
      totalRecords: 1,
    })
    const wrapper = await createWrapper()
    expect(wrapper.text()).toContain('Fund Transfer – Youth Wing – August 2026')
    expect(wrapper.text()).toContain('Arun Kumar')
    await wrapper.get('[data-testid="approval-title-301"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/approvals/301')
  })

  it('tags Fund Transfer requests in the table and the cards, and no others', async () => {
    getAssigned.mockResolvedValue({
      items: [
        makeRequest({ id: '301', title: 'Fund Transfer – Alpha', requestKind: 'FundTransfer' }),
        makeRequest({ id: '302', title: 'Laptop Refresh' }),
      ],
      totalRecords: 2,
    })
    const wrapper = await createWrapper()
    expect(wrapper.get('[data-testid="fund-transfer-tag-301"]').text()).toBe('Fund Transfer')
    expect(wrapper.find('[data-testid="fund-transfer-tag-302"]').exists()).toBe(false)
    const toggle = wrapper.findComponent({ name: 'ViewModeToggle' })
    toggle.vm.$emit('update:modelValue', 'card')
    await flushPromises()
    const card = wrapper.get('[data-testid="approval-card-301"]')
    expect(card.get('[data-testid="fund-transfer-tag-301"]').text()).toBe('Fund Transfer')
    expect(wrapper.find('[data-testid="fund-transfer-tag-302"]').exists()).toBe(false)
  })

  it('shows only the title, requester, date and status columns, with no row menu', async () => {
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
    expect(wrapper.findAllComponents({ name: 'RecordActionMenu' })).toHaveLength(0)
  })

  it('sends the status tab and requester filters to the API from the first page', async () => {
    const wrapper = await createWrapper()
    wrapper.findComponent({ name: 'BaseTable' }).vm.$emit('lazy:load', { first: 10, rows: 10 })
    await flushPromises()

    await wrapper.findComponent({ name: 'AppTabs' }).vm.$emit('update:value', 'Pending')
    await flushPromises()
    expect(getAssigned).toHaveBeenLastCalledWith(firstPage({ status: 'Pending' }))

    select(wrapper, 'filter-requester-select').vm.$emit('update:modelValue', 'Sam')
    await flushPromises()
    expect(getAssigned).toHaveBeenLastCalledWith(
      firstPage({ status: 'Pending', requestedBy: 'Sam' }),
    )
  })

  it('takes requester options from the page and keeps the active choice selectable', async () => {
    const wrapper = await createWrapper()
    const requesters = select(wrapper, 'filter-requester-select')
    expect(requesters.props('options')).toEqual([
      { label: 'All Requesters', value: 'All' },
      { label: 'Alex Morgan', value: 'Alex Morgan' },
      { label: 'Sam', value: 'Sam' },
    ])

    getAssigned.mockResolvedValue({ items: [], totalRecords: 0 })
    requesters.vm.$emit('update:modelValue', 'Sam')
    await flushPromises()
    expect(select(wrapper, 'filter-requester-select').props('options')).toEqual([
      { label: 'All Requesters', value: 'All' },
      { label: 'Sam', value: 'Sam' },
    ])
  })

  it('sends a submitted search to the API', async () => {
    const wrapper = await createWrapper()
    await wrapper.find('[data-testid="approval-search-input"]').setValue('relief')
    await wrapper.find('form[role="search"]').trigger('submit')
    await flushPromises()
    expect(getAssigned).toHaveBeenLastCalledWith(firstPage({ search: 'relief' }))
  })

  it('requests other pages through the table', async () => {
    const wrapper = await createWrapper()
    wrapper.findComponent({ name: 'BaseTable' }).vm.$emit('lazy:load', { first: 10, rows: 10 })
    await flushPromises()
    expect(getAssigned).toHaveBeenLastCalledWith({ pageNumber: 2, pageSize: 10, filterMap: {} })
  })

  it('opens the approval once when a table row is clicked', async () => {
    const wrapper = await createWrapper()
    await wrapper.find('[data-testid="table-row-102"]').trigger('click')
    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith('/approvals/102')
  })

  it.each([
    ['click', {}],
    ['keydown', { key: 'Enter' }],
  ])('opens the approval once on a title %s', async (event, options) => {
    const wrapper = await createWrapper()
    const title = wrapper.find('[data-testid="approval-title-102"]')
    expect(title.attributes()).toMatchObject({ role: 'link', tabindex: '0' })
    await title.trigger(event, options)
    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith('/approvals/102')
  })

  it('uses the Requests layout: shared status tabs, a requester select next to search, and the view toggle', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.findComponent({ name: 'AppTabList' }).props('tabs')).toBe(REQUEST_STATUS_TABS)
    expect(wrapper.find('[data-testid="filter-status-select"]').exists()).toBe(false)
    const requesters = select(wrapper, 'filter-requester-select')
    expect(requesters.attributes('filter')).toBeDefined()
    expect(wrapper.find('label[for="approval-requester-filter"]').text()).toBe('Requested by')
    const actions = wrapper.find('[data-testid="approvals-toolbar-actions"]')
    expect(actions.findComponent({ name: 'ViewModeToggle' }).exists()).toBe(true)
  })

  it('toggles between Table and Card view for approvals', async () => {
    const wrapper = await createWrapper()

    await wrapper.find('[data-testid="view-mode-card"]').trigger('click')
    expect(wrapper.find('[data-testid="approvals-card-grid"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="approvals-table-wrapper"]').exists()).toBe(false)

    await wrapper.find('[data-testid="view-mode-table"]').trigger('click')
    expect(wrapper.find('[data-testid="approvals-table-wrapper"]').exists()).toBe(true)
  })

  describe('card view', () => {
    async function createCardWrapper() {
      const wrapper = await createWrapper()
      await wrapper.find('[data-testid="view-mode-card"]').trigger('click')
      return wrapper
    }

    const card = (wrapper: Awaited<ReturnType<typeof createWrapper>>, id: string) =>
      wrapper.find(`[data-testid="approval-card-${id}"]`)

    it('renders each approval with the shared AppCard and the stage or status badge', async () => {
      const wrapper = await createCardWrapper()
      expect(wrapper.findAllComponents({ name: 'AppCard' })).toHaveLength(2)

      const active = card(wrapper, '102')
      expect(active.find('[data-testid="approval-card-title"]').text()).toBe('Laptop Refresh')
      const stage = active.find('[data-testid="approval-card-status"]')
      expect(stage.text()).toBe('Stage 2: HR Review')
      expect(stage.attributes('data-tone')).toBe('brand')
      expect(active.find('[data-testid="approval-card-meta-submittedAt"]').text()).toContain(
        'Submitted Oct 18, 2026',
      )
      expect(active.find('[data-testid="approval-card-avatar-icon"]').classes()).toContain(
        'pi-check-square',
      )

      const done = card(wrapper, '105').find('[data-testid="approval-card-status"]')
      expect(done.text()).toBe('Approved')
      expect(done.attributes('data-tone')).toBe('success')
      expect(card(wrapper, '105').text()).toContain('Sam')
    })

    it('navigates to approval detail exactly once per card activation', async () => {
      const wrapper = await createCardWrapper()
      await card(wrapper, '102').find('[data-testid="approval-card-button"]').trigger('click')
      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/approvals/102')
    })

    it('Review navigates once and does not also activate the card', async () => {
      const wrapper = await createCardWrapper()
      await wrapper.find('[data-testid="approval-card-review-102"]').trigger('click')
      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/approvals/102')
    })

    it('offers a View-only menu that navigates once', async () => {
      const wrapper = await createCardWrapper()
      const menu = card(wrapper, '102').findComponent({ name: 'RecordActionMenu' })
      expect(menu.props()).toMatchObject({ title: 'Actions for Laptop Refresh', canView: true })
      expect(menu.props('canUpdate')).toBeFalsy()
      expect(menu.props('canDelete')).toBeFalsy()

      await wrapper.find('[data-testid="actions-approval-card-102-view"]').trigger('click')
      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith('/approvals/102')
    })

    it('shows a Concern Raised badge in the warning tone', async () => {
      getAssigned.mockResolvedValue({
        items: [makeRequest({ id: '104', title: 'Sponsorship', status: 'ConcernRaised' })],
        totalRecords: 1,
      })
      const wrapper = await createCardWrapper()
      const badge = card(wrapper, '104').find('[data-testid="approval-card-status"]')
      expect(badge.text()).toBe('Concern Raised')
      expect(badge.attributes('data-tone')).toBe('warning')
    })
  })

  it('shows the shared no-data state only when the load succeeds with no rows', async () => {
    getAssigned.mockResolvedValue({ items: [], totalRecords: 0 })
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="empty-approvals-state"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="approvals-error-state"]').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'NoData' }).text()).toBe('No records found')
  })

  it('disables the status tabs except All only when no approvals exist', async () => {
    const disabledTabs = (wrapper: Awaited<ReturnType<typeof createWrapper>>) =>
      REQUEST_STATUS_TABS.filter(
        (tab) => wrapper.get(`[data-testid="${tab.testId}"]`).attributes('disabled') !== undefined,
      ).map((tab) => tab.value)
    expect(disabledTabs(await createWrapper())).toEqual([])
    setActivePinia(createPinia())
    getAssigned.mockResolvedValue({ items: [], totalRecords: 0 })
    expect(disabledTabs(await createWrapper())).toEqual([
      'Pending',
      'ConcernRaised',
      'Approved',
      'Cancelled',
    ])
  })

  it('hides search and requester and disables the toggle when no approvals exist', async () => {
    getAssigned.mockResolvedValue({ items: [], totalRecords: 0 })
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="approval-search-input"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="filter-requester-select"]').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'ViewModeToggle' }).props('disabled')).toBe(true)
  })

  it('shows an error with Retry instead of the empty state when the load fails', async () => {
    getAssigned.mockRejectedValueOnce(makeHttpError(503, 'Service unavailable'))
    const wrapper = await createWrapper()

    expect(wrapper.find('[data-testid="approvals-error-state"]').text()).toContain(
      'Service unavailable',
    )
    expect(wrapper.find('[data-testid="empty-approvals-state"]').exists()).toBe(false)

    await wrapper.find('[data-testid="approvals-error-state-retry"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Laptop Refresh')
  })

  describe('role switcher', () => {
    it('is hidden when mock mode is off', async () => {
      vi.stubEnv('VITE_USE_MOCK_API', 'false')
      const wrapper = await createWrapper()
      expect(wrapper.find('[data-testid="approver-role-select"]').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Logged in as')
    })

    it('appears in mock mode, and switching sets the caller and reloads the list', async () => {
      vi.stubEnv('VITE_USE_MOCK_API', 'true')
      resetMockRequests()
      const wrapper = await createWrapper()
      await vi.dynamicImportSettled()
      await flushPromises()

      const switcher = select(wrapper, 'approver-role-select')
      const actions = wrapper.find('[data-testid="approvals-toolbar-actions"]')
      expect(actions.find('[data-testid="approver-role-select"]').exists()).toBe(true)
      expect(wrapper.find('label[for="approver-role-select"]').text()).toBe('Logged in as')
      // The Treasurer is labelled in the switcher only
      const treasurer = mockApproverUsers.find((u) => u.userId === MOCK_TREASURER_USER_ID)!
      expect(switcher.props('options')).toEqual(
        mockApproverUsers.map((u) =>
          u === treasurer ? { ...u, name: `${u.name} (Treasurer)` } : u,
        ),
      )
      expect(switcher.props('modelValue')).toEqual(mockApproverUsers[0])
      getAssigned.mockClear()

      switcher.vm.$emit('update:modelValue', mockApproverUsers[1])
      await flushPromises()

      expect(resolveMockCaller().userId).toBe(mockApproverUsers[1]!.userId)
      expect(getAssigned).toHaveBeenCalledWith(firstPage())

      // Choosing the Treasurer signs in with the real name, without the label
      const labelled = (switcher.props('options') as typeof mockApproverUsers).find(
        (u) => u.userId === MOCK_TREASURER_USER_ID,
      )!
      switcher.vm.$emit('update:modelValue', labelled)
      await flushPromises()
      expect(resolveMockCaller()).toMatchObject({
        userId: MOCK_TREASURER_USER_ID,
        name: treasurer.name,
      })
      resetMockRequests()
    })
  })
})

describe('request module production code', () => {
  it('has no static fixture import', () => {
    const sources = import.meta.glob('../**/*.{ts,vue}', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>
    const production = Object.entries(sources).filter(
      ([path]) => !path.endsWith('.spec.ts') && !path.endsWith('SpecStubs.ts'),
    )
    expect(production.length).toBeGreaterThan(10)
    production.forEach(([path, source]) => {
      expect(source, path).not.toMatch(/from\s+['"]@\/mocks/)
    })
  })

  it('has no calls to the old routes', () => {
    const services = import.meta.glob('../services/*Service.ts', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>
    Object.values(services).forEach((source) => {
      expect(source).not.toMatch(/['"`]\/approvals(?:\/|['"`])|\/users\/approvers|\/api\/v1/)
    })
  })
})
