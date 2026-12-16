import { describe, it, expect, vi, beforeEach, type MockInstance } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import RequestDetailView from './RequestDetailView.vue'
import { approvalService } from '@/modules/request-management/services/approvalService'
import { requestService } from '@/modules/request-management/services/requestService'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { flushPromises, makeHttpError, makeRequest } from '@/test/requestFactories'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { id: '102' },
  }),
  useRouter: () => ({
    push: mockPush,
  }),
}))

const mockAddToast = vi.fn()
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({
    add: mockAddToast,
  }),
}))

const concernHistory = {
  id: '1',
  stageSequence: 1,
  stageTitle: 'Committee President',
  actorName: 'Committee President',
  actorEmail: 'president@shraddha.org',
  action: 'ConcernRaised' as const,
  comment: '<p>Attach the <strong>quotation</strong></p>',
  timestamp: '2026-10-20T10:00:00.000Z',
}

const requesterConcern = makeRequest({
  status: 'ConcernRaised',
  availableActions: ['ResolveConcern'],
  concernRecipient: {
    userId: 101,
    name: 'Alex Morgan',
    email: 'user@shraddha.org',
    isRequester: true,
  },
  history: [concernHistory],
})

describe('RequestDetailView.vue', () => {
  let getRequestById: MockInstance<typeof requestService.getRequestById>

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockAddToast.mockReset()
    getRequestById = vi.spyOn(requestService, 'getRequestById')
  })

  async function createWrapper(
    request: RequestDto = makeRequest({ availableActions: [] }),
    extraStubs: Record<string, unknown> = {},
  ) {
    getRequestById.mockResolvedValue(request)
    const wrapper = mount(RequestDetailView, {
      global: {
        plugins: [PrimeVue],
        stubs: {
          AppButton: {
            template:
              '<button class="app-button" @click="$emit(\'click\', $event)"><slot>{{ label }}</slot></button>',
            props: ['label'],
          },
          ApprovalProgressPanel: {
            template: '<div class="approval-timeline-stub" />',
            props: ['stages'],
          },
          RichTextEditor: {
            name: 'RichTextEditor',
            template:
              '<div class="rich-text-stub"><textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><span v-if="invalid" class="error">{{ errorMessage }}</span></div>',
            props: { modelValue: String, invalid: Boolean, errorMessage: String, image: Boolean },
          },
          ...extraStubs,
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  it('loads and renders request details and metadata', async () => {
    const wrapper = await createWrapper()
    expect(getRequestById).toHaveBeenCalledWith('102')
    expect(wrapper.find('[data-testid="request-detail-title"]').text()).toBe('Stage 2 Request')
    expect(wrapper.text()).toContain('Alex Morgan')
    expect(wrapper.text()).toContain('HR Manager')
    expect(wrapper.text()).toContain('Stage 2 of 3')
  })

  it('shows the submitted time in IST, reading offset-less backend timestamps as UTC', async () => {
    const wrapper = await createWrapper(
      makeRequest({ availableActions: [], createdAt: '2026-11-06T09:17:24.8011345' }),
    )
    expect(wrapper.text().toLowerCase()).toContain('submitted 06 nov 2026, 02:47 pm')
  })

  it('shows the venue and schedule of an event request', async () => {
    const wrapper = await createWrapper(
      makeRequest({
        availableActions: [],
        logistics: {
          venue: 'Main Hall',
          startDate: '2026-12-05',
          startTime: '09:30:00',
          endDate: '2026-12-06',
          endTime: '17:00:00',
        },
      }),
    )
    const summary = wrapper.get('[data-testid="request-logistics"]').text().toLowerCase()
    expect(summary).toContain('main hall')
    expect(summary).toContain('date: 05 dec 2026 - 06 dec 2026')
    expect(summary).toContain('time: 09:30 am - 05:00 pm')
  })

  it('shows a single date when the event starts and ends on the same day', async () => {
    const wrapper = await createWrapper(
      makeRequest({
        availableActions: [],
        logistics: {
          venue: 'Main Hall',
          startDate: '2026-12-05',
          startTime: '09:30:00',
          endDate: '2026-12-05',
          endTime: '17:00:00',
        },
      }),
    )
    const summary = wrapper.get('[data-testid="request-logistics"]').text().toLowerCase()
    expect(summary).toContain('date: 05 dec 2026')
    expect(summary).not.toContain('05 dec 2026 -')
    expect(summary).toContain('time: 09:30 am - 05:00 pm')
  })

  it('shows no venue or schedule for other requests', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="request-logistics"]').exists()).toBe(false)
  })

  it('renders the rich-text description with formatting', async () => {
    const wrapper = await createWrapper(
      makeRequest({
        descriptionHtml: '<h2>Plan</h2><p><strong>$3,500</strong></p><ul><li>A</li></ul>',
      }),
    )
    const content = wrapper.find('[data-testid="request-description-content"]')
    expect(content.find('h2').text()).toBe('Plan')
    expect(content.find('strong').text()).toBe('$3,500')
    expect(content.find('ul li').text()).toBe('A')
  })

  it('neutralizes a malicious description', async () => {
    const wrapper = await createWrapper(
      makeRequest({
        descriptionHtml:
          '<img src=x onerror="alert(1)"><a href="javascript:alert(1)">link</a><p>Body</p>',
      }),
    )
    const html = wrapper.find('[data-testid="request-description-content"]').html()
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('Body')
  })

  it('navigates back to /requests', async () => {
    const wrapper = await createWrapper()
    await wrapper.find('[data-testid="page-layout-back"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/requests')
  })

  it('shows the API message when the request cannot be loaded', async () => {
    getRequestById.mockRejectedValue(makeHttpError(403, 'You do not have access to this request.'))
    const wrapper = mount(RequestDetailView, { global: { plugins: [PrimeVue] } })
    await flushPromises()
    expect(wrapper.find('[data-testid="request-detail-error"]').text()).toContain(
      'You do not have access to this request.',
    )
  })

  it.each([
    ['Approved', 'Fully Approved'],
    ['Cancelled', 'Terminated'],
    ['Pending', 'Sequential Review'],
  ] as const)('renders the %s status', async (status, label) => {
    const wrapper = await createWrapper(
      makeRequest({ status, availableActions: [], createdAt: 'bad' }),
    )
    expect(wrapper.text()).toContain(label)
    expect(wrapper.text()).toContain('Submitted N/A')
  })

  describe('concern routed to the requester', () => {
    it('shows who raised the concern, its formatted reason and the resolution editor', async () => {
      const wrapper = await createWrapper(requesterConcern)
      const banner = wrapper.find('[data-testid="requester-concern-banner"]')
      expect(banner.text()).toContain('Concern Raised By :')
      expect(banner.text()).toContain('Concern Reason :')
      expect(banner.text()).toContain('Attach the quotation')
      expect(banner.text()).not.toContain('<p>')
      expect(banner.find('strong').exists()).toBe(true)
      expect(wrapper.find('[data-testid="requester-resolution-panel"]').exists()).toBe(true)
    })

    it('requires resolution remarks', async () => {
      const resolveSpy = vi.spyOn(approvalService, 'submitAction')
      const wrapper = await createWrapper(requesterConcern)

      await wrapper.find('[data-testid="requester-recontinue-btn"]').trigger('click')
      await flushPromises()

      expect(wrapper.find('[data-testid="requester-resolution-error"]').text()).toContain(
        'Resolution comments are required',
      )
      expect(resolveSpy).not.toHaveBeenCalled()
    })

    it('posts ResolveConcern and updates from the response with no refetch', async () => {
      const resolved = makeRequest({
        availableActions: [],
        history: [concernHistory],
        title: 'Resumed Request',
      })
      const resolveSpy = vi.spyOn(approvalService, 'submitAction').mockResolvedValue(resolved)
      const wrapper = await createWrapper(requesterConcern)
      getRequestById.mockClear()

      await wrapper.find('textarea').setValue('Quotation attached')
      await wrapper.find('[data-testid="requester-recontinue-btn"]').trigger('click')
      await flushPromises()

      expect(resolveSpy).toHaveBeenCalledWith('102', {
        action: 'ResolveConcern',
        message: '<p>Quotation attached</p>',
      })
      expect(getRequestById).not.toHaveBeenCalled()
      expect(wrapper.find('[data-testid="request-detail-title"]').text()).toBe('Resumed Request')
      expect(wrapper.find('[data-testid="requester-resolution-panel"]').exists()).toBe(false)
      expect(mockAddToast).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }))
    })

    it.each([403, 422])('shows the API message and reloads on HTTP %i', async (status) => {
      vi.spyOn(approvalService, 'submitAction').mockRejectedValue(
        makeHttpError(status, 'This concern was already resolved.'),
      )
      const wrapper = await createWrapper(requesterConcern)
      getRequestById.mockClear()
      getRequestById.mockResolvedValue(makeRequest({ availableActions: [] }))

      await wrapper.find('textarea').setValue('Fixed')
      await wrapper.find('[data-testid="requester-recontinue-btn"]').trigger('click')
      await flushPromises()

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'error',
          detail: 'This concern was already resolved.',
        }),
      )
      expect(getRequestById).toHaveBeenCalledWith('102')
      expect(wrapper.find('[data-testid="requester-resolution-panel"]').exists()).toBe(false)
    })

    it('keeps the remarks and does not reload on a server error', async () => {
      vi.spyOn(approvalService, 'submitAction').mockRejectedValue(makeHttpError(500))
      const wrapper = await createWrapper(requesterConcern)
      getRequestById.mockClear()

      await wrapper.find('textarea').setValue('Fixed')
      await wrapper.find('[data-testid="requester-recontinue-btn"]').trigger('click')
      await flushPromises()

      expect(getRequestById).not.toHaveBeenCalled()
      expect(wrapper.find('textarea').element.value).toBe('Fixed')
    })
  })

  it('shows no resolution controls to a requester who is not the recipient', async () => {
    const wrapper = await createWrapper(
      makeRequest({
        status: 'ConcernRaised',
        availableActions: [],
        concernRecipient: { userId: 12, name: 'President', email: 'p@e', isRequester: false },
        history: [concernHistory],
      }),
    )
    expect(wrapper.find('[data-testid="request-detail-status"]').text()).toContain('Concern Raised')
    expect(wrapper.find('.approval-timeline-stub').exists()).toBe(true)
    expect(wrapper.find('[data-testid="requester-concern-banner"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="requester-resolution-panel"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="requester-recontinue-btn"]').exists()).toBe(false)
  })

  describe('Edit and Delete allowed by the API', () => {
    const allowed = () => makeRequest({ availableActions: [], canEdit: true, canDelete: true })
    const dialog = (wrapper: Awaited<ReturnType<typeof createWrapper>>) =>
      wrapper
        .findComponent({ name: 'RequestDeleteDialog' })
        .findComponent({ name: 'ConfirmDialog' })
    const confirm = async (wrapper: Awaited<ReturnType<typeof createWrapper>>) => {
      await wrapper.find('[data-testid="delete-request-btn"]').trigger('click')
      dialog(wrapper).vm.$emit('confirm')
      await flushPromises()
    }

    it('hides both controls when the API disallows them', async () => {
      const wrapper = await createWrapper(makeRequest({ canEdit: false, canDelete: false }))
      expect(wrapper.find('[data-testid="edit-request-btn"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="delete-request-btn"]').exists()).toBe(false)
    })

    it('opens the edit screen', async () => {
      const wrapper = await createWrapper(allowed())
      await wrapper.find('[data-testid="edit-request-btn"]').trigger('click')
      expect(mockPush).toHaveBeenCalledWith('/requests/102/edit')
    })

    it('names the request in the confirmation and sends nothing until confirmed', async () => {
      const remove = vi.spyOn(requestService, 'deleteRequest')
      const wrapper = await createWrapper(allowed())
      await wrapper.find('[data-testid="delete-request-btn"]').trigger('click')

      expect(dialog(wrapper).props('visible')).toBe(true)
      expect(dialog(wrapper).props('message')).toBe(
        'Delete "Stage 2 Request"? This action cannot be undone.',
      )
      dialog(wrapper).vm.$emit('cancel')
      await flushPromises()
      expect(dialog(wrapper).props('visible')).toBe(false)
      expect(remove).not.toHaveBeenCalled()
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('deletes once confirmed and returns to the list without showing an error', async () => {
      const remove = vi.spyOn(requestService, 'deleteRequest').mockResolvedValue()
      const wrapper = await createWrapper(allowed())
      await confirm(wrapper)

      expect(remove).toHaveBeenCalledWith('102')
      expect(mockPush).toHaveBeenCalledWith('/requests')
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'Request deleted successfully' }),
      )
    })

    it.each([
      [makeHttpError(500, 'Service down'), 'Service down', 0],
      [makeHttpError(500), 'Failed to delete request. Please try again.', 0],
      [makeHttpError(403, 'Not yours'), 'Not yours', 1],
      [makeHttpError(404, 'Gone'), 'Gone', 1],
    ])('reports a failed delete (%#) and stays', async (error, detail, reloads) => {
      vi.spyOn(requestService, 'deleteRequest').mockRejectedValue(error)
      const wrapper = await createWrapper(allowed())
      getRequestById.mockClear()
      await confirm(wrapper)

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'error', detail }),
      )
      expect(dialog(wrapper).props('visible')).toBe(false)
      expect(getRequestById).toHaveBeenCalledTimes(reloads)
      expect(mockPush).not.toHaveBeenCalled()
    })
  })

  describe('Edit and Delete while the API sends no flags', () => {
    it('shows Edit and Delete in the header once the details load', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.find('[data-testid="edit-request-btn"]').text()).toBe('Edit')
      expect(wrapper.find('[data-testid="delete-request-btn"]').text()).toBe('Delete')
    })

    it('hides Edit and Delete when the details fail to load', async () => {
      getRequestById.mockRejectedValue(makeHttpError(404))
      const wrapper = mount(RequestDetailView, { global: { plugins: [PrimeVue] } })
      await flushPromises()
      expect(wrapper.find('[data-testid="request-detail-error"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="edit-request-btn"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="delete-request-btn"]').exists()).toBe(false)
    })

    it.each(['edit', 'delete'])(
      'shows a coming soon toast for %s with no API request or navigation',
      async (action) => {
        const wrapper = await createWrapper()
        getRequestById.mockClear()
        const submitAction = vi.spyOn(approvalService, 'submitAction')

        await wrapper.find(`[data-testid="${action}-request-btn"]`).trigger('click')
        await flushPromises()

        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ severity: 'info', summary: 'Coming soon' }),
        )
        expect(getRequestById).not.toHaveBeenCalled()
        expect(submitAction).not.toHaveBeenCalled()
        expect(mockPush).not.toHaveBeenCalled()
      },
    )
  })

  it('uses the full content width with no max-width container', async () => {
    const wrapper = await createWrapper()
    const root = wrapper.find('.request-detail-view')
    expect(root.classes()).toContain('w-full')
    expect(root.classes()).not.toContain('max-w-5xl')
    expect(root.classes()).not.toContain('mx-auto')
  })

  describe('70:30 layout', () => {
    it('splits into a 7/10 content column and a sticky 3/10 side panel on wide screens', async () => {
      const wrapper = await createWrapper(requesterConcern)
      expect(wrapper.get('[data-testid="request-detail-layout"]').classes()).toContain(
        'xl:grid-cols-10',
      )
      const sidebar = wrapper.get('[data-testid="request-detail-sidebar"]')
      expect(sidebar.classes()).toEqual(expect.arrayContaining(['xl:sticky', 'xl:col-span-3']))
      expect(sidebar.find('[data-testid="requester-resolution-panel"]').exists()).toBe(true)
      expect(sidebar.find('.approval-timeline-stub').exists()).toBe(true)
      expect(sidebar.find('[data-testid="request-description-content"]').exists()).toBe(false)
    })

    it('shows only the progress in the side panel when there is nothing to resolve', async () => {
      const wrapper = await createWrapper()
      const sidebar = wrapper.get('[data-testid="request-detail-sidebar"]')
      expect(sidebar.find('[data-testid="requester-resolution-panel"]').exists()).toBe(false)
      expect(sidebar.find('.approval-timeline-stub').exists()).toBe(true)
    })
  })

  it('titles the timeline "Approval Progress"', async () => {
    const wrapper = await createWrapper(makeRequest({ availableActions: [] }), {
      ApprovalProgressPanel: false,
    })
    expect(wrapper.text()).toContain('Approval Progress')
    expect(wrapper.text()).not.toContain('Approval Pipeline')
  })

  describe('page header and history', () => {
    it('titles the page "Request Details" with one h1 and the request title as a section heading', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.findAll('h1')).toHaveLength(1)
      expect(wrapper.get('h1').text()).toBe('Request Details')
      const requestTitle = wrapper.get('[data-testid="request-detail-title"]')
      expect(requestTitle.element.tagName).toBe('H2')
    })

    it('shows an icon-only back button and subtitle on the title row', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.find('[data-testid="app-breadcrumb"]').exists()).toBe(false)
      const header = wrapper.get('[data-testid="page-layout-header"]')
      expect(header.find('h1').exists()).toBe(true)
      const back = header.get('[data-testid="page-layout-back"]')
      expect(back.text()).toBe('')
      expect(back.attributes('aria-label')).toBe('Back to Requests')
      expect(header.find('[data-testid="page-layout-subtitle"]').exists()).toBe(true)
    })

    it('shows the history inline in a History card, newest first, with formatted comments', async () => {
      const wrapper = await createWrapper(
        makeRequest({
          availableActions: [],
          history: [
            {
              id: 'h1',
              stageSequence: 1,
              stageTitle: 'Submission',
              actorName: 'Alex Morgan',
              actorEmail: 'user@shraddha.org',
              action: 'Submitted',
              comment: '<p>Initial <strong>request</strong></p>',
              timestamp: '2026-10-15T09:00:00Z',
              roles: [
                { id: 19, roleName: 'Normal User' },
                { id: 7, roleName: 'Super Admin' },
              ],
            },
            {
              id: 'h2',
              stageSequence: 1,
              stageTitle: 'Committee President',
              actorName: 'Committee President',
              actorEmail: 'president@shraddha.org',
              action: 'Approved',
              comment: null,
              timestamp: '2026-10-16T09:00:00Z',
              roles: [],
            },
          ],
        }),
      )
      const card = wrapper.get('[data-testid="request-history-card"]')
      expect(card.get('h3').text()).toBe('History')
      const headlines = card.findAll('[data-testid="history-headline"]').map((h) => h.text())
      expect(headlines).toEqual([
        'Approved at Stage 1 · Committee President',
        'Submitted the request for approval',
      ])
      expect(card.findAll('[data-testid="history-meta"]').map((m) => m.text())).toEqual([
        '• Super Admin',
      ])
      const comment = card.get('[data-testid="history-description"]')
      expect(comment.get('strong').text()).toBe('request')
      expect(comment.text()).not.toContain('<p>')
    })
  })

  it('takes the resolution response in a plain textarea, with no rich text editor', async () => {
    const wrapper = await createWrapper(requesterConcern)
    expect(wrapper.findAllComponents({ name: 'RichTextEditor' })).toHaveLength(0)
    expect(wrapper.find('[data-testid="requester-resolution-editor"]').element.tagName).toBe(
      'TEXTAREA',
    )
  })
})
