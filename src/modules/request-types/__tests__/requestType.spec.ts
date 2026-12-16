import { beforeEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RequestTypeForm from '../components/RequestTypeForm.vue'
import { requestTypeSchema } from '../schemas/requestTypeSchema'
import type { RequestType, RequestTypePayload } from '../types/requestType.types'
import { flushPromises } from '@/test/requestFactories'
import {
  MOCK_IN_USE_REQUEST_TYPE_ID,
  createRequestType,
  deleteRequestType,
  getRequestTypesPage,
  resetRequestTypeFixture,
  setRequestTypeStatus,
  updateRequestType,
} from '@/mocks/fixtures/requestType.fixture'
import { requestTypeRoutes } from '@/mocks/requestTypeRoutes'

const valid = {
  name: 'Trip',
  description: '',
  requiresEventLogistics: false,
  isActive: true,
}

describe('requestTypeSchema', () => {
  it('accepts valid values and applies defaults', async () => {
    await expect(requestTypeSchema.isValid(valid)).resolves.toBe(true)
  })
  it.each(['', 'a', 'bad!name'])('rejects name %j', async (name) => {
    await expect(requestTypeSchema.isValid({ ...valid, name })).resolves.toBe(false)
  })
  it('rejects a 1-char description', async () => {
    await expect(requestTypeSchema.isValid({ ...valid, description: 'x' })).resolves.toBe(false)
  })
})

describe('requestType fixture', () => {
  beforeEach(resetRequestTypeFixture)

  const list = (pageNumber = 1, pageSize = 100) =>
    getRequestTypesPage({ pagination: { pageNumber, pageSize } }).data as {
      data: RequestType[]
      totalRecords: number
    }
  const ids = (pageNumber?: number, pageSize?: number) =>
    list(pageNumber, pageSize).data.map((t) => t.id)

  it('paginates, newest first', () => {
    expect(ids(1, 2)).toEqual([25, 24])
    expect(ids(2, 2)).toEqual([23, 22])
    expect(list().totalRecords).toBe(25)
  })
  it('holds four-field records and drops unsupported properties', () => {
    createRequestType({ ...valid, code: 'X', displayOrder: 1 } as RequestTypePayload)
    for (const item of list().data)
      expect(Object.keys(item).sort()).toEqual(
        ['description', 'id', 'isActive', 'name', 'requiresEventLogistics'].sort(),
      )
  })
  it('lists the most recently created or changed type first', () => {
    createRequestType(valid)
    expect(ids()[0]).toBe(26)
    updateRequestType(2, { ...valid, name: 'Renamed' })
    expect(ids().slice(0, 2)).toEqual([2, 26])
    setRequestTypeStatus(3, true)
    expect(ids().slice(0, 3)).toEqual([3, 2, 26])
  })
  it('rejects a duplicate name on create and rename', () => {
    const duplicate = { ...valid, name: ' budget approval ' }
    for (const result of [createRequestType(duplicate), updateRequestType(1, duplicate)]) {
      expect(result.status).toBe(409)
      expect(result.data).toMatchObject({
        errors: ['A request type with this name already exists.'],
      })
    }
    expect(list().totalRecords).toBe(25)
  })
  it('accepts an update that keeps its own name', () => {
    expect(updateRequestType(2, { ...valid, name: 'Budget Approval' }).status).toBe(200)
  })
  it('404s unknown ids', () => {
    expect(updateRequestType(99, valid).status).toBe(404)
  })
  it('refuses to delete an in-use type, deletes others', () => {
    const r = deleteRequestType(MOCK_IN_USE_REQUEST_TYPE_ID)
    expect(r.status).toBe(409)
    expect(deleteRequestType(2).status).toBe(200)
  })
  it('toggles status', () => {
    expect(setRequestTypeStatus(3, true).status).toBe(200)
    expect(setRequestTypeStatus(99, true).status).toBe(404)
  })
})

describe('requestTypeRoutes', () => {
  const base = '/approvals/request-types'
  const find = (url: string, method: string) =>
    requestTypeRoutes.find((r) => r.pathMatcher(url, method))

  it('matches each endpoint to a distinct route', () => {
    expect(find(`${base}/pagination`, 'POST')).toBeDefined()
    expect(find(base, 'POST')).toBeDefined()
    expect(find(`${base}/5/status`, 'PUT')).not.toBe(find(`${base}/5`, 'PUT'))
    expect(find(`${base}/5`, 'DELETE')).toBeDefined()
    expect(find('/approvals/requests', 'POST')).toBeUndefined()
  })
  it('returns an http response wrapper', async () => {
    resetRequestTypeFixture()
    const route = find(`${base}/1`, 'DELETE')!
    const out = (await route.handler(`${base}/1`, 'DELETE')) as { status: number }
    expect(out.status).toBe(409)
  })
})

describe('RequestTypeForm', () => {
  const render = (props: { initialData?: RequestType; serverError?: string } = {}) =>
    mount(RequestTypeForm, { props, global: { plugins: [PrimeVue] } })
  const submit = async (wrapper: VueWrapper) => {
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  const nameField = (wrapper: VueWrapper) => wrapper.get('.md\\:col-span-2')
  const row = { id: 1, ...valid, name: 'Booking', code: 'B', displayOrder: 3 } as RequestType
  const sent = { description: null, requiresEventLogistics: false, isActive: true }

  it('has no code or display order input and gives Name the full width', () => {
    const wrapper = render()
    expect(wrapper.find('#rt-code').exists()).toBe(false)
    expect(wrapper.text()).not.toMatch(/code|display order/i)
    expect(nameField(wrapper).find('#rt-name').exists()).toBe(true)
  })
  it('sends exactly the four fields with the defaults', async () => {
    const wrapper = render()
    await wrapper.get('#rt-name').setValue('Trip')
    await submit(wrapper)
    expect(wrapper.emitted('submit')?.[0]).toStrictEqual([{ name: 'Trip', ...sent }])
  })
  it('does not send extra row properties', async () => {
    const wrapper = render({ initialData: row })
    await submit(wrapper)
    expect(wrapper.emitted('submit')?.[0]).toStrictEqual([{ name: 'Booking', ...sent }])
  })
  it('shows the save error below Name and keeps the entered values', async () => {
    const wrapper = render()
    await wrapper.get('#rt-name').setValue('Trip')
    await wrapper.setProps({ serverError: 'Name taken' })
    expect(nameField(wrapper).get('small').text()).toBe('Name taken')
    expect(wrapper.get<HTMLInputElement>('#rt-name').element.value).toBe('Trip')
  })
  it('prefers a Name validation error and sends nothing', async () => {
    const wrapper = render({ serverError: 'Name taken' })
    await submit(wrapper)
    expect(nameField(wrapper).get('small').text()).toBe('Name is required')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })
})
