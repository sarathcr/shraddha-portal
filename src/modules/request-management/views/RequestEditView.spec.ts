import { describe, it, expect, vi, beforeEach, type MockInstance } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import RequestEditView from './RequestEditView.vue'
import { requestService } from '@/modules/request-management/services/requestService'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { requestTypeService } from '@/modules/request-types/services/requestTypeService'
import router from '@/core/router'
import { flushPromises, makeHttpError, makeRequest, makeStage } from '@/test/requestFactories'

const mockPush = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ params: { id: '102' } }),
  useRouter: () => ({ push: mockPush }),
}))

const mockAddToast = vi.fn()
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: mockAddToast }) }))

const requestType = (id: number, name: string, requiresEventLogistics: boolean) => ({
  id,
  name,
  description: null,
  requiresEventLogistics,
  isActive: true,
})
const TYPES = [requestType(1, 'Event', true), requestType(2, 'Budget', false)]
const typePage = { items: TYPES, totalRecords: 2, pageNumber: 1, pageSize: 100 }

const PRESIDENT = { userId: 12, name: 'Anita Rao', email: 'president@example.com', department: '' }
const DEFAULT_FLOW = { stageName: 'Committee President', president: PRESIDENT }

const IMAGE = '<img src="data:image/png;base64,iVBORw0KGgo=">'
const hrStage = makeStage({
  id: 's2',
  sequence: 2,
  title: 'HR Review',
  approverUserId: 13,
  approverName: 'HR Manager',
  approverEmail: 'hr@shraddha.org',
  status: 'Completed',
})

const stored = (overrides: Partial<RequestDto> = {}): RequestDto =>
  makeRequest({
    status: 'Approved',
    title: 'Annual Day',
    descriptionHtml: `<p><strong>Agenda</strong></p>${IMAGE}<script>alert(1)</script>`,
    requestTypeId: 1,
    canEdit: true,
    canDelete: true,
    logistics: {
      venue: 'Main Hall',
      startDate: '2026-12-05',
      startTime: '09:30:00',
      endDate: '2026-12-06',
      endTime: '17:00:00',
    },
    stages: [makeStage({ approverName: 'Anita Rao', status: 'Completed' }), hrStage],
    ...overrides,
  })

describe('RequestEditView.vue', () => {
  let getRequestById: MockInstance<typeof requestService.getRequestById>
  let updateRequest: MockInstance<typeof requestService.updateRequest>

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockAddToast.mockReset()
    getRequestById = vi.spyOn(requestService, 'getRequestById').mockResolvedValue(stored())
    updateRequest = vi.spyOn(requestService, 'updateRequest').mockResolvedValue(stored())
    vi.spyOn(requestService, 'getDefaultFlow').mockResolvedValue(DEFAULT_FLOW)
    vi.spyOn(requestService, 'searchApprovers').mockResolvedValue([])
    vi.spyOn(requestTypeService, 'list').mockResolvedValue(typePage)
  })

  async function createWrapper() {
    const wrapper = mount(RequestEditView, {
      global: {
        plugins: [PrimeVue],
        stubs: {
          Toast: { template: '<div />' },
          AppButton: {
            name: 'AppButton',
            template:
              '<button :disabled="disabled" @click="$emit(\'click\', $event)">{{ label }}</button>',
            props: ['label', 'disabled', 'loading'],
          },
          RichTextEditor: {
            name: 'RichTextEditor',
            template: '<div />',
            props: ['modelValue', 'disabled', 'errorMessage'],
          },
          ApprovalFlowConfigurator: {
            name: 'ApprovalFlowConfigurator',
            template: '<div />',
            props: ['modelValue', 'readOnly', 'flowError'],
          },
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>
  const find = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}"]`)
  const titleValue = (wrapper: Wrapper) =>
    (find(wrapper, 'request-title-input').element as HTMLInputElement).value
  const typeSelect = (wrapper: Wrapper) => wrapper.findComponent({ name: 'AppSelect' })
  const flow = (wrapper: Wrapper) => wrapper.findComponent({ name: 'ApprovalFlowConfigurator' })
  const stageApprovers = (wrapper: Wrapper) =>
    (flow(wrapper).props('modelValue') as { sequence: number; approverUserId: number }[]).map(
      (s) => [s.sequence, s.approverUserId],
    )
  const saveButton = (wrapper: Wrapper) =>
    wrapper
      .findAllComponents({ name: 'AppButton' })
      .find((b) => b.props('label') === 'Save Changes')!
  const save = async (wrapper: Wrapper) => {
    await find(wrapper, 'save-request-btn').trigger('click')
    await flushPromises()
  }

  it('titles the page "Edit Request" with a back control to the details', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.find('h1').text()).toBe('Edit Request')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    const layout = wrapper.findComponent({ name: 'PageLayout' })
    expect(layout.props()).toMatchObject({
      backLabel: 'Back to Request Details',
      backTo: '/requests/102',
    })
  })

  it('is routed at /requests/:id/edit', () => {
    expect(router.resolve('/requests/102/edit').matched.at(-1)?.path).toBe('/requests/:id/edit')
  })

  describe('prefill', () => {
    it('fills every field and stage from the request, with wall-clock dates', async () => {
      const wrapper = await createWrapper()
      expect(getRequestById).toHaveBeenCalledWith('102')
      expect(titleValue(wrapper)).toBe('Annual Day')
      expect(typeSelect(wrapper).props('modelValue')).toBe(1)
      expect((find(wrapper, 'request-venue-input').element as HTMLInputElement).value).toBe(
        'Main Hall',
      )
      const [start, end] = wrapper.findAllComponents({ name: 'AppDatePicker' })
      expect(start!.props('modelValue')).toEqual(new Date(2026, 11, 5, 9, 30))
      expect(end!.props('modelValue')).toEqual(new Date(2026, 11, 6, 17, 0))
      expect(stageApprovers(wrapper)).toEqual([
        [1, 12],
        [2, 13],
      ])
      expect(find(wrapper, 'request-type-unavailable').exists()).toBe(false)
      expect(find(wrapper, 'flow-president-notice').exists()).toBe(false)
    })

    it('keeps formatting and images in the description, sanitized', async () => {
      const wrapper = await createWrapper()
      const html = wrapper.findComponent({ name: 'RichTextEditor' }).props('modelValue') as string
      expect(html).toContain('<strong>Agenda</strong>')
      expect(html).toContain(IMAGE)
      expect(html).not.toContain('script')
    })

    it.each([
      ['the request', () => getRequestById.mockReturnValue(new Promise(() => {}))],
      [
        'the request types',
        () => vi.mocked(requestTypeService.list).mockReturnValue(new Promise(() => {})),
      ],
      [
        'the default flow',
        () => vi.mocked(requestService.getDefaultFlow).mockReturnValue(new Promise(() => {})),
      ],
    ])('cannot save before %s has loaded', async (_name, keepPending) => {
      keepPending()
      const wrapper = await createWrapper()
      const button = find(wrapper, 'save-request-btn')
      expect(!button.exists() || button.attributes('disabled') !== undefined).toBe(true)
    })

    it('asks for another type when the stored one is no longer active', async () => {
      getRequestById.mockResolvedValue(stored({ requestTypeId: 99 }))
      const wrapper = await createWrapper()
      expect(typeSelect(wrapper).props('modelValue')).toBeNull()
      expect(find(wrapper, 'request-type-unavailable').text()).toContain(
        'The previous request type is no longer available. Select another.',
      )

      await save(wrapper)
      expect(find(wrapper, 'request-type-error').text()).toBe('Request type is required')
      expect(updateRequest).not.toHaveBeenCalled()

      typeSelect(wrapper).vm.$emit('update:modelValue', 1)
      await flushPromises()
      expect(find(wrapper, 'request-type-unavailable').exists()).toBe(false)
      expect((find(wrapper, 'request-venue-input').element as HTMLInputElement).value).toBe(
        'Main Hall',
      )
    })

    it('shows the current President and drops their later stage', async () => {
      vi.mocked(requestService.getDefaultFlow).mockResolvedValue({
        stageName: 'Committee President',
        president: { ...PRESIDENT, userId: 13, name: 'HR Manager' },
      })
      const wrapper = await createWrapper()
      expect(stageApprovers(wrapper)).toEqual([[1, 13]])
      expect(find(wrapper, 'flow-president-notice').text()).toContain(
        'HR Manager is now the Committee President, so the "HR Review" stage was removed.',
      )
    })

    it.each([
      ['the API disallows editing', () => Promise.resolve(stored({ canEdit: false }))],
      ['the API sends no flag', () => Promise.resolve(stored({ canEdit: undefined }))],
      ['the request cannot be loaded', () => Promise.reject(makeHttpError(404, 'Not found'))],
    ])('shows an error and no form when %s', async (_name, response) => {
      getRequestById.mockImplementation(response)
      const wrapper = await createWrapper()
      expect(find(wrapper, 'request-edit-error').exists()).toBe(true)
      expect(find(wrapper, 'request-title-input').exists()).toBe(false)
      expect(find(wrapper, 'save-request-btn').exists()).toBe(false)

      const back = wrapper.findAll('button').find((b) => b.text() === 'Go to Requests')!
      await back.trigger('click')
      expect(mockPush).toHaveBeenCalledWith('/requests')
    })
  })

  describe('saving', () => {
    it('warns that approval restarts', async () => {
      const wrapper = await createWrapper()
      expect(find(wrapper, 'request-edit-restart-warning').text()).toContain(
        'restarts the approval flow at Stage 1',
      )
    })

    it('sends the form, opens the details and keeps the returned data', async () => {
      const updated = stored({ status: 'Pending', title: 'Renamed' })
      updateRequest.mockResolvedValue(updated)
      const wrapper = await createWrapper()
      await find(wrapper, 'request-title-input').setValue(' Renamed ')
      getRequestById.mockClear()
      await save(wrapper)

      expect(updateRequest).toHaveBeenCalledWith(
        '102',
        expect.objectContaining({
          title: 'Renamed',
          requestTypeId: 1,
          logistics: {
            venue: 'Main Hall',
            startAt: new Date(2026, 11, 5, 9, 30),
            endAt: new Date(2026, 11, 6, 17, 0),
          },
        }),
      )
      expect(mockPush).toHaveBeenCalledWith('/requests/102')
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'Request updated successfully' }),
      )
      await useRequestStore().openRequest('102')
      expect(getRequestById).not.toHaveBeenCalled()
      expect(useRequestStore().currentRequest).toEqual(updated)
    })

    it('validates like the New Request form', async () => {
      const wrapper = await createWrapper()
      await find(wrapper, 'request-title-input').setValue('  ')
      await save(wrapper)
      expect(find(wrapper, 'title-error').text()).toBe('Request title is required')
      expect(updateRequest).not.toHaveBeenCalled()
    })

    it.each([
      [makeHttpError(400, 'Bad title'), 'Bad title'],
      [makeHttpError(422, 'No President'), 'No President'],
      [makeHttpError(500), 'Failed to update request. Please try again.'],
    ])('stays on the form with input preserved (%#)', async (error, detail) => {
      updateRequest.mockRejectedValue(error)
      const wrapper = await createWrapper()
      await find(wrapper, 'request-title-input').setValue('Kept')
      await save(wrapper)

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'error', detail }),
      )
      expect(mockPush).not.toHaveBeenCalled()
      expect(titleValue(wrapper)).toBe('Kept')
      expect(saveButton(wrapper).props('disabled')).toBe(false)
    })

    it.each([403, 404])('returns to the list on HTTP %i', async (status) => {
      updateRequest.mockRejectedValue(makeHttpError(status, 'No longer editable'))
      const wrapper = await createWrapper()
      await save(wrapper)
      expect(mockPush).toHaveBeenCalledWith('/requests')
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'No longer editable' }),
      )
    })

    it('prevents a duplicate save while one is in flight', async () => {
      updateRequest.mockReturnValue(new Promise(() => {}))
      const wrapper = await createWrapper()
      await save(wrapper)
      expect(saveButton(wrapper).props()).toMatchObject({ loading: true, disabled: true })
      await save(wrapper)
      expect(updateRequest).toHaveBeenCalledTimes(1)
    })

    it('returns to the details on Cancel without sending anything', async () => {
      const wrapper = await createWrapper()
      await find(wrapper, 'cancel-edit-btn').trigger('click')
      expect(mockPush).toHaveBeenCalledWith('/requests/102')
      expect(updateRequest).not.toHaveBeenCalled()
    })
  })
})
