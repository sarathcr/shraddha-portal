import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RequestCreateView from './RequestCreateView.vue'
import { AppFloatLabel, FormGrid } from '@/shared/components'
import { requestService } from '@/modules/request-management/services/requestService'
import { requestTypeService } from '@/modules/request-types/services/requestTypeService'
import { flushPromises, makeHttpError } from '@/test/requestFactories'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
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

const DEFAULT_FLOW = {
  stageName: 'Committee President',
  president: { userId: 12, name: 'Anita Rao', email: 'president@example.com', department: '' },
}

const requestType = (id: number, name: string, requiresEventLogistics: boolean) => ({
  id,
  name,
  description: null,
  requiresEventLogistics,
  isActive: true,
})

const typePage = (items: ReturnType<typeof requestType>[]) => ({
  items,
  totalRecords: items.length,
  pageNumber: 1,
  pageSize: 100,
})

// "Event Review" has no logistics, so visibility cannot be depending on the name
const TYPES = [requestType(1, 'Event', true), requestType(2, 'Event Review', false)]

const FlowStub = {
  name: 'ApprovalFlowConfigurator',
  template: '<div class="approval-flow-stub">{{ flowError }}</div>',
  props: ['modelValue', 'readOnly', 'flowError'],
  emits: ['update:modelValue', 'validationError'],
}

describe('RequestCreateView.vue', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  beforeEach(() => {
    // The logistics dates below must stay in the future; only the clock is faked
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 30) })
    setActivePinia(createPinia())
    vi.restoreAllMocks()
    // The request type dropdown needs it, and jsdom lacks it. Plain functions survive mock resets
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockPush.mockReset()
    mockAddToast.mockReset()
    vi.spyOn(requestService, 'getDefaultFlow').mockResolvedValue(DEFAULT_FLOW)
    vi.spyOn(requestService, 'searchApprovers').mockResolvedValue([])
    vi.spyOn(requestTypeService, 'list').mockResolvedValue(typePage(TYPES))
  })

  async function createWrapper() {
    const wrapper = mount(RequestCreateView, {
      global: {
        plugins: [PrimeVue],
        stubs: {
          PageLayout: {
            template: '<div><h1>{{ title }}</h1><slot /></div>',
            props: ['title'],
          },
          Toast: { template: '<div class="toast-stub" />' },
          AppButton: {
            template:
              '<button class="app-button" :disabled="disabled" @click="$emit(\'click\', $event)"><slot>{{ label }}</slot></button>',
            props: ['label', 'disabled', 'loading'],
          },
          RichTextEditor: {
            name: 'RichTextEditor',
            template:
              '<div class="rich-text-stub"><textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><span v-if="invalid" class="error">{{ errorMessage }}</span></div>',
            props: { modelValue: String, invalid: Boolean, errorMessage: String, image: Boolean },
          },
          ApprovalFlowConfigurator: FlowStub,
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>

  const typeSelect = (wrapper: Wrapper) => wrapper.findComponent({ name: 'AppSelect' })

  async function selectType(wrapper: Wrapper, id: number) {
    typeSelect(wrapper).vm.$emit('update:modelValue', id)
    await flushPromises()
  }

  async function fillLogistics(wrapper: Wrapper, start: Date, end: Date) {
    await wrapper.find('[data-testid="request-venue-input"]').setValue(' Main Hall ')
    const [startPicker, endPicker] = wrapper.findAllComponents({ name: 'AppDatePicker' })
    startPicker!.vm.$emit('update:modelValue', start)
    endPicker!.vm.$emit('update:modelValue', end)
    await flushPromises()
  }

  async function fillForm(wrapper: Awaited<ReturnType<typeof createWrapper>>) {
    await selectType(wrapper, 2)
    await wrapper.find('[data-testid="request-title-input"]').setValue('  Q4 Requisition  ')
    await wrapper.find('textarea').setValue('<p>Items</p>')
  }

  const submit = async (wrapper: Awaited<ReturnType<typeof createWrapper>>) => {
    await wrapper.find('[data-testid="submit-request-btn"]').trigger('click')
    await flushPromises()
  }

  it('renders request creation form elements', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.find('h1').text()).toBe('New Request')
    expect(wrapper.find('[data-testid="request-title-input"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="request-description-editor"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="approval-flow-configurator"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="submit-request-btn"]').exists()).toBe(true)
  })

  it('pins Stage 1 to the President returned by the API', async () => {
    const wrapper = await createWrapper()
    const flow = wrapper.findComponent(FlowStub)
    expect(flow.props('modelValue')).toEqual([
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Anita Rao',
        approverEmail: 'president@example.com',
      },
    ])
    expect(flow.props('readOnly')).toBe(false)
    expect(flow.props('flowError')).toBeNull()
  })

  const never = () => new Promise<never>(() => {})

  it.each([
    ['default flow', () => vi.mocked(requestService.getDefaultFlow).mockImplementation(never)],
    ['request types', () => vi.mocked(requestTypeService.list).mockImplementation(never)],
  ])('shows only the page skeleton while the %s is loading', async (_name, keepPending) => {
    keepPending()
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="request-create-loading"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="request-title-input"]').exists()).toBe(false)
    expect(wrapper.findComponent(FlowStub).exists()).toBe(false)
    expect(wrapper.find('[data-testid="submit-request-btn"]').exists()).toBe(false)
  })

  it('replaces the skeleton with the form once the data is present', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="request-create-loading"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="request-title-input"]').exists()).toBe(true)
  })

  it.each([
    ['returns no president', () => Promise.resolve(null)],
    ['fails', () => Promise.reject(makeHttpError(500))],
  ])('shows an error and disables Submit when the default flow %s', async (_name, result) => {
    vi.spyOn(requestService, 'getDefaultFlow').mockImplementation(result)
    const createSpy = vi.spyOn(requestService, 'createRequest')
    const wrapper = await createWrapper()

    expect(wrapper.findComponent(FlowStub).props('flowError')).toContain(
      'active Committee President is required',
    )
    const submitBtn = wrapper.find('[data-testid="submit-request-btn"]')
    expect(submitBtn.attributes('disabled')).toBeDefined()

    await fillForm(wrapper)
    await submit(wrapper)
    expect(createSpy).not.toHaveBeenCalled()
  })

  it('validates empty title and rejects submission', async () => {
    const wrapper = await createWrapper()
    const createSpy = vi.spyOn(requestService, 'createRequest')

    await submit(wrapper)

    expect(wrapper.find('[data-testid="title-error"]').text()).toBe('Request title is required')
    expect(createSpy).not.toHaveBeenCalled()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('uses the shared floating-label field and invalid state for the title', async () => {
    const wrapper = await createWrapper()
    const field = wrapper.findComponent(AppFloatLabel)
    expect(field.exists()).toBe(true)
    expect(field.attributes('class') ?? '').not.toContain('text-')
    expect(wrapper.findComponent(FormGrid).exists()).toBe(true)
    expect(field.find('label[for="request-title-input"]').text()).toContain('Request Title')

    await submit(wrapper)
    const input = wrapper.findComponent({ name: 'AppInputText' })
    expect(input.props('invalid')).toBe(true)
    expect(input.attributes('class')).not.toMatch(/!border|border-semantic/)
    expect(wrapper.get('[data-testid="title-error"]').classes()).toContain('text-semantic-error')
  })

  it('validates empty description and rejects submission', async () => {
    const wrapper = await createWrapper()
    await wrapper.find('[data-testid="request-title-input"]').setValue('Q4 Equipment Requisition')
    const createSpy = vi.spyOn(requestService, 'createRequest')

    await submit(wrapper)

    expect(wrapper.text()).toContain('Request description is required')
    expect(createSpy).not.toHaveBeenCalled()
  })

  it('blocks submission when a stage has no approver, until the flow changes', async () => {
    const wrapper = await createWrapper()
    const createSpy = vi.spyOn(requestService, 'createRequest')
    await fillForm(wrapper)
    const flow = wrapper.findComponent(FlowStub)
    const president = (flow.props('modelValue') as unknown[])[0]
    flow.vm.$emit('update:modelValue', [
      president,
      { sequence: 2, title: 'Stage 2', approverUserId: null, approverName: '', approverEmail: '' },
    ])
    await wrapper.vm.$nextTick()

    await submit(wrapper)
    expect(wrapper.find('[data-testid="flow-validation-error"]').text()).toContain(
      'assign an approver',
    )
    const alert = wrapper
      .findAllComponents({ name: 'AppAlert' })
      .find((a) => a.attributes('data-testid') === 'flow-validation-error')!
    expect(alert.props('tone')).toBe('error')
    expect(createSpy).not.toHaveBeenCalled()

    flow.vm.$emit('update:modelValue', [president])
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="flow-validation-error"]').exists()).toBe(false)
  })

  it('blocks submission while the flow has a duplicate approver error', async () => {
    const wrapper = await createWrapper()
    const createSpy = vi.spyOn(requestService, 'createRequest')
    await fillForm(wrapper)
    wrapper.findComponent(FlowStub).vm.$emit('validationError', 'Duplicate')
    await submit(wrapper)
    expect(createSpy).not.toHaveBeenCalled()
  })

  it('submits a valid request with approver IDs and redirects to /requests', async () => {
    const createSpy = vi
      .spyOn(requestService, 'createRequest')
      .mockResolvedValue({ id: 9, status: 'Pending' })
    const wrapper = await createWrapper()
    await fillForm(wrapper)

    await submit(wrapper)

    expect(createSpy).toHaveBeenCalledWith({
      title: 'Q4 Requisition',
      descriptionHtml: '<p>Items</p>',
      requestTypeId: 2,
      stages: [expect.objectContaining({ sequence: 1, approverUserId: 12 })],
    })
    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', detail: 'Request submitted successfully' }),
    )
    expect(mockPush).toHaveBeenCalledWith('/requests')
  })

  it('disables Submit while in-flight and ignores repeated clicks', async () => {
    const createSpy = vi
      .spyOn(requestService, 'createRequest')
      .mockReturnValue(new Promise(() => {}))
    const wrapper = await createWrapper()
    await fillForm(wrapper)

    await submit(wrapper)
    expect(wrapper.find('[data-testid="submit-request-btn"]').attributes('disabled')).toBeDefined()
    expect(createSpy).toHaveBeenCalledTimes(1)
  })

  it('cancels creation and redirects to /requests', async () => {
    const wrapper = await createWrapper()
    await wrapper.find('[data-testid="cancel-request-btn"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/requests')
  })

  it.each([400, 422])('shows the API message and preserves input on HTTP %i', async (status) => {
    vi.spyOn(requestService, 'createRequest').mockRejectedValue(
      makeHttpError(status, 'Approvers must be unique across stages.'),
    )
    const wrapper = await createWrapper()
    await fillForm(wrapper)

    await submit(wrapper)

    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'Approvers must be unique across stages.',
      }),
    )
    expect(mockPush).not.toHaveBeenCalled()
    const title = wrapper.find<HTMLInputElement>('[data-testid="request-title-input"]')
    expect(title.element.value).toBe('  Q4 Requisition  ')
    expect(wrapper.find('textarea').element.value).toBe('<p>Items</p>')
    expect((wrapper.findComponent(FlowStub).props('modelValue') as unknown[]).length).toBe(1)
  })

  it('falls back to a generic message when the API sends none', async () => {
    vi.spyOn(requestService, 'createRequest').mockRejectedValue(makeHttpError(500))
    const wrapper = await createWrapper()
    await fillForm(wrapper)
    await submit(wrapper)
    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Failed to submit request. Please try again.' }),
    )
  })

  it('offers Insert Image on the description editor', async () => {
    const wrapper = await createWrapper()
    const editor = wrapper.findComponent({ name: 'RichTextEditor' })
    expect(editor.props('image')).toBe(true)
  })

  describe('request type', () => {
    const submitButton = (wrapper: Wrapper) => wrapper.find('[data-testid="submit-request-btn"]')

    it('offers the active types with none preselected', async () => {
      const wrapper = await createWrapper()
      const select = typeSelect(wrapper)
      expect(select.props('options')).toEqual(TYPES)
      expect(select.props('modelValue')).toBeNull()
      expect(wrapper.text()).toContain('Request Type')
    })

    it('shows the load error and disables Submit', async () => {
      vi.mocked(requestTypeService.list).mockRejectedValue(new Error('No access'))
      const wrapper = await createWrapper()
      expect(wrapper.find('[data-testid="request-types-load-error"]').text()).toContain('No access')
      expect(submitButton(wrapper).attributes('disabled')).toBeDefined()
    })

    it('explains when no active type exists and disables Submit', async () => {
      vi.mocked(requestTypeService.list).mockResolvedValue(typePage([]))
      const wrapper = await createWrapper()
      expect(wrapper.find('[data-testid="request-types-empty"]').text()).toContain(
        'No active request types are available. Please contact your administrator.',
      )
      expect(submitButton(wrapper).attributes('disabled')).toBeDefined()
    })

    it('requires a type', async () => {
      const createSpy = vi.spyOn(requestService, 'createRequest')
      const wrapper = await createWrapper()
      await submit(wrapper)
      expect(wrapper.find('[data-testid="request-type-error"]').text()).toBe(
        'Request type is required',
      )
      expect(createSpy).not.toHaveBeenCalled()
    })

    it('shows logistics fields only for types that require them', async () => {
      const wrapper = await createWrapper()
      const venue = () => wrapper.find('[data-testid="request-venue-input"]')
      const pickers = () => wrapper.findAllComponents({ name: 'AppDatePicker' })
      expect(venue().exists()).toBe(false)

      await selectType(wrapper, 1)
      expect(venue().exists()).toBe(true)
      expect(pickers()).toHaveLength(2)
      expect(wrapper.text()).toContain('Start Date and Time *')
      expect(wrapper.text()).toContain('End Date and Time *')

      await selectType(wrapper, 2)
      expect(venue().exists()).toBe(false)
      expect(pickers()).toHaveLength(0)
    })

    it('shows inline logistics errors and sends nothing', async () => {
      const createSpy = vi.spyOn(requestService, 'createRequest')
      const wrapper = await createWrapper()
      await fillForm(wrapper)
      await selectType(wrapper, 1)
      await submit(wrapper)
      expect(wrapper.get('[data-testid="venue-error"]').text()).toBe('Venue is required')
      expect(wrapper.get('[data-testid="request-start-input-error"]').text()).toBe(
        'Start date and time is required',
      )
      expect(wrapper.get('[data-testid="request-end-input-error"]').text()).toBe(
        'End date and time is required',
      )
      expect(createSpy).not.toHaveBeenCalled()
    })

    it('submits an event request with its logistics', async () => {
      const createSpy = vi
        .spyOn(requestService, 'createRequest')
        .mockResolvedValue({ id: 3, status: 'Pending' })
      const wrapper = await createWrapper()
      await fillForm(wrapper)
      await selectType(wrapper, 1)
      const start = new Date(2026, 11, 5, 9, 30)
      const end = new Date(2026, 11, 5, 17, 0)
      await fillLogistics(wrapper, start, end)
      await submit(wrapper)
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          requestTypeId: 1,
          logistics: { venue: ' Main Hall ', startAt: start, endAt: end },
        }),
      )
      expect(mockPush).toHaveBeenCalledWith('/requests')
    })

    it('blocks a start date in the past', async () => {
      const createSpy = vi.spyOn(requestService, 'createRequest')
      const wrapper = await createWrapper()
      await fillForm(wrapper)
      await selectType(wrapper, 1)
      const [startPicker] = wrapper.findAllComponents({ name: 'AppDatePicker' })
      expect(startPicker!.props('minDate')).toEqual(new Date(2026, 10, 30))
      await fillLogistics(wrapper, new Date(2026, 10, 29, 9, 30), new Date(2026, 11, 5, 17, 0))
      await submit(wrapper)
      expect(wrapper.get('[data-testid="request-start-input-error"]').text()).toBe(
        'Start date cannot be in the past',
      )
      expect(createSpy).not.toHaveBeenCalled()
    })

    it('shows an error as soon as a past start time is selected', async () => {
      vi.setSystemTime(new Date(2026, 10, 30, 12, 0))
      const createSpy = vi.spyOn(requestService, 'createRequest')
      const wrapper = await createWrapper()
      await fillForm(wrapper)
      await selectType(wrapper, 1)
      const [startPicker] = wrapper.findAllComponents({ name: 'AppDatePicker' })
      startPicker!.vm.$emit('focus')
      await fillLogistics(wrapper, new Date(2026, 10, 30, 9, 30), new Date(2026, 11, 5, 17, 0))
      const error = () => wrapper.get('[data-testid="request-start-input-error"]').text()
      expect(error()).toBe('Start time cannot be in the past')
      await submit(wrapper)
      expect(error()).toBe('Start time cannot be in the past')
      expect(createSpy).not.toHaveBeenCalled()
    })

    it('blocks an end in the past', async () => {
      vi.setSystemTime(new Date(2026, 10, 30, 12, 0))
      const createSpy = vi.spyOn(requestService, 'createRequest')
      const wrapper = await createWrapper()
      await fillForm(wrapper)
      await selectType(wrapper, 1)
      const [, endPicker] = wrapper.findAllComponents({ name: 'AppDatePicker' })
      expect(endPicker!.props('minDate')).toEqual(new Date(2026, 10, 30))
      await fillLogistics(wrapper, new Date(2026, 11, 5, 9, 30), new Date(2026, 10, 30, 9, 0))
      await submit(wrapper)
      expect(wrapper.get('[data-testid="request-end-input-error"]').text()).toBe(
        'End time cannot be in the past',
      )
      expect(createSpy).not.toHaveBeenCalled()
    })

    it.each([400, 422])('keeps the type and logistics on HTTP %i', async (status) => {
      vi.spyOn(requestService, 'createRequest').mockRejectedValue(makeHttpError(status, 'No'))
      const wrapper = await createWrapper()
      await fillForm(wrapper)
      await selectType(wrapper, 1)
      const start = new Date(2026, 11, 5, 9, 30)
      const end = new Date(2026, 11, 6, 9, 0)
      await fillLogistics(wrapper, start, end)
      await submit(wrapper)

      expect(mockPush).not.toHaveBeenCalled()
      expect(typeSelect(wrapper).props('modelValue')).toBe(1)
      const venue = wrapper.find<HTMLInputElement>('[data-testid="request-venue-input"]')
      expect(venue.element.value).toBe(' Main Hall ')
      const pickers = wrapper.findAllComponents({ name: 'AppDatePicker' })
      expect(pickers.map((p) => p.props('modelValue'))).toEqual([start, end])
    })
  })
})
