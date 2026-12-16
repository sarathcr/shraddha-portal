import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { requestService } from '@/modules/request-management/services/requestService'
import { requestTypeService } from '@/modules/request-types/services/requestTypeService'
import { flushPromises } from '@/test/requestFactories'
import { useRequestCreate } from './useRequestCreate'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: vi.fn() }) }))

const TYPES = [
  { id: 1, requiresEventLogistics: true },
  { id: 2, requiresEventLogistics: false },
  { id: 3, requiresEventLogistics: true },
].map((t) => ({
  ...t,
  name: `Type ${t.id}`,
  description: null,
  isActive: true,
}))

const start = new Date(2026, 11, 5, 9, 30)
const end = new Date(2026, 11, 5, 17, 0)

type Composable = ReturnType<typeof useRequestCreate>

async function setup() {
  let form!: Composable
  mount(
    defineComponent({
      setup() {
        form = useRequestCreate()
        return () => h('div')
      },
    }),
  )
  await flushPromises()
  return form
}

const fillBasics = (form: Composable) => {
  form.title.value = 'Title'
  form.descriptionHtml.value = '<p>Body</p>'
}

async function selectType(form: Composable, id: number) {
  form.requestTypeId.value = id
  await nextTick()
}

async function fillLogistics(form: Composable) {
  form.venue.value = 'Main Hall'
  form.startAt.value = start
  form.endAt.value = end
  await nextTick()
}

describe('useRequestCreate request type and logistics', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 30) })
    setActivePinia(createPinia())
    vi.restoreAllMocks()
    vi.spyOn(requestService, 'getDefaultFlow').mockResolvedValue({
      stageName: 'Committee President',
      president: { userId: 12, name: 'A', email: 'a@e', department: '' },
    })
    vi.spyOn(requestService, 'createRequest').mockResolvedValue({ id: 1, status: 'Pending' })
    vi.spyOn(requestTypeService, 'list').mockResolvedValue({
      items: TYPES,
      totalRecords: TYPES.length,
      pageNumber: 1,
      pageSize: 100,
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('is not ready, and does not submit, until types have loaded', async () => {
    vi.mocked(requestTypeService.list).mockReturnValue(new Promise(() => {}))
    const form = await setup()
    fillBasics(form)
    expect(form.isReady.value).toBe(false)
    await form.onSubmit()
    expect(requestService.createRequest).not.toHaveBeenCalled()
  })

  it('requires a type, and clears that error on selection', async () => {
    const form = await setup()
    fillBasics(form)
    await form.onSubmit()
    expect(form.requestTypeError.value).toBe('Request type is required')
    expect(requestService.createRequest).not.toHaveBeenCalled()

    await selectType(form, 2)
    expect(form.requestTypeError.value).toBe('')
  })

  it('shows all errors together', async () => {
    const form = await setup()
    await selectType(form, 1)
    await form.onSubmit()
    expect(form.titleError.value).toBeTruthy()
    expect(form.descriptionError.value).toBeTruthy()
    expect(form.logisticsErrors.value).toEqual({
      venue: 'Venue is required',
      startAt: 'Start date and time is required',
      endAt: 'End date and time is required',
    })
    expect(requestService.createRequest).not.toHaveBeenCalled()
  })

  it('clears each logistics error when that field is edited', async () => {
    const form = await setup()
    await selectType(form, 1)
    await form.onSubmit()

    form.venue.value = 'Hall'
    await nextTick()
    expect(form.logisticsErrors.value.venue).toBe('')
    expect(form.logisticsErrors.value.startAt).toBeTruthy()

    form.startAt.value = start
    form.endAt.value = end
    await nextTick()
    expect(form.logisticsErrors.value).toEqual({ venue: '', startAt: '', endAt: '' })
  })

  it('shows a schedule error on focus and keeps it current as values change', async () => {
    const form = await setup()
    await selectType(form, 1)
    form.onScheduleFocus('startAt')
    expect(form.logisticsErrors.value).toEqual({
      venue: '',
      startAt: 'Start date and time is required',
      endAt: '',
    })

    form.startAt.value = new Date(2026, 11, 5)
    await nextTick()
    expect(form.logisticsErrors.value.startAt).toBe('Select a valid start time')

    form.startAt.value = start
    await nextTick()
    expect(form.logisticsErrors.value.startAt).toBe('')
  })

  it('clears values and errors on a type without logistics', async () => {
    const form = await setup()
    await selectType(form, 1)
    await fillLogistics(form)
    form.venue.value = ''
    await nextTick()
    await form.onSubmit()

    await selectType(form, 2)
    await selectType(form, 1)
    expect([form.venue.value, form.startAt.value, form.endAt.value]).toEqual(['', null, null])
    expect(form.logisticsErrors.value).toEqual({ venue: '', startAt: '', endAt: '' })
  })

  it('keeps values between two logistics types', async () => {
    const form = await setup()
    await selectType(form, 1)
    await fillLogistics(form)
    await selectType(form, 3)
    expect([form.venue.value, form.startAt.value, form.endAt.value]).toEqual([
      'Main Hall',
      start,
      end,
    ])
  })

  it('submits logistics for an event type', async () => {
    const form = await setup()
    fillBasics(form)
    await selectType(form, 1)
    await fillLogistics(form)
    await form.onSubmit()
    expect(requestService.createRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        requestTypeId: 1,
        logistics: { venue: 'Main Hall', startAt: start, endAt: end },
      }),
    )
  })

  it('submits no stale logistics after switching to a general type', async () => {
    const form = await setup()
    fillBasics(form)
    await selectType(form, 1)
    await fillLogistics(form)
    await selectType(form, 2)
    await form.onSubmit()
    const dto = vi.mocked(requestService.createRequest).mock.calls[0]![0]
    expect(dto.requestTypeId).toBe(2)
    expect(dto).not.toHaveProperty('logistics')
  })
})
