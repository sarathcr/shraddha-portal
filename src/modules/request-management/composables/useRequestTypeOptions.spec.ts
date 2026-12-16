import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@/test/requestFactories'
import { requestTypeService } from '@/modules/request-types/services/requestTypeService'
import { REQUEST_TYPES_LOAD_ERROR, useRequestTypeOptions } from './useRequestTypeOptions'

vi.mock('@/modules/request-types/services/requestTypeService', () => ({
  requestTypeService: { list: vi.fn() },
}))

const type = (id: number, isActive = true) => ({
  id,
  name: `Type ${id}`,
  description: null,
  requiresEventLogistics: false,
  isActive,
})

const page = (items: ReturnType<typeof type>[], totalRecords = items.length) => ({
  items,
  totalRecords,
  pageNumber: 1,
  pageSize: 100,
})

async function setup() {
  let options!: ReturnType<typeof useRequestTypeOptions>
  mount(
    defineComponent({
      setup() {
        options = useRequestTypeOptions()
        return () => h('div')
      },
    }),
  )
  await flushPromises()
  return options
}

describe('useRequestTypeOptions', () => {
  beforeEach(() => {
    vi.mocked(requestTypeService.list).mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('loads the first page and keeps only active request types', async () => {
    vi.mocked(requestTypeService.list).mockResolvedValue(page([type(7), type(8, false)]))
    const options = await setup()

    expect(requestTypeService.list).toHaveBeenCalledWith(
      { pageNumber: 1, pageSize: 100 },
      REQUEST_TYPES_LOAD_ERROR,
    )
    expect(options.typeOptions.value.map(({ id }) => id)).toEqual([7])
    expect(options.areTypesReady.value).toBe(true)
    expect(options.isLoadingTypes.value).toBe(false)
  })

  it('reads every page and preserves backend order', async () => {
    vi.mocked(requestTypeService.list)
      .mockResolvedValueOnce(page([type(1), type(2, false)], 3))
      .mockResolvedValueOnce(page([type(3)], 3))
    const options = await setup()

    expect(requestTypeService.list).toHaveBeenCalledTimes(2)
    expect(requestTypeService.list).toHaveBeenNthCalledWith(
      2,
      { pageNumber: 2, pageSize: 100 },
      REQUEST_TYPES_LOAD_ERROR,
    )
    expect(options.typeOptions.value.map(({ id }) => id)).toEqual([1, 3])
  })

  it('stops on an empty page even if the total is never reached', async () => {
    vi.mocked(requestTypeService.list)
      .mockResolvedValueOnce(page([type(1)], 5))
      .mockResolvedValueOnce(page([], 5))

    await setup()
    expect(requestTypeService.list).toHaveBeenCalledTimes(2)
  })

  it('reports loading while request types are loading', () => {
    vi.mocked(requestTypeService.list).mockReturnValue(new Promise(() => {}))
    let options!: ReturnType<typeof useRequestTypeOptions>
    mount(
      defineComponent({
        setup() {
          options = useRequestTypeOptions()
          return () => h('div')
        },
      }),
    )

    expect(options.isLoadingTypes.value).toBe(true)
    expect(options.hasNoActiveTypes.value).toBe(false)
    expect(options.areTypesReady.value).toBe(false)
  })

  it('flags an empty result when no request type is active', async () => {
    vi.mocked(requestTypeService.list).mockResolvedValue(page([type(1, false)]))
    const options = await setup()

    expect(options.hasNoActiveTypes.value).toBe(true)
    expect(options.areTypesReady.value).toBe(false)
  })

  it('exposes the service error', async () => {
    vi.mocked(requestTypeService.list).mockRejectedValue(new Error('Forbidden'))
    const options = await setup()

    expect(options.typesLoadError.value).toBe('Forbidden')
    expect(options.hasNoActiveTypes.value).toBe(false)
    expect(options.areTypesReady.value).toBe(false)
  })
})
