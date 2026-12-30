import { ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { useEventForm } from './useEventForm'

const get = vi.hoisted(() => vi.fn())

vi.mock('@/shared/constants', () => ({
  approvalApi: { get },
}))

describe('useEventForm approved requests', () => {
  it('loads only from the approved-events endpoint', async () => {
    get.mockResolvedValue({
      data: {
        succeeded: true,
        data: [
          {
            id: 42,
            title: 'Approved Camp',
            startDate: '2026-11-27',
            endDate: '2026-11-27',
            startTime: '09:00',
            endTime: '12:00',
            venue: 'Community Hall',
          },
        ],
      },
    })

    const eventTypes = ref([
      { id: 'type-1', eventTypeName: 'Community', description: '', isCustom: true },
    ])
    const eventTypeField = ref('type-1')
    const requestId = ref('')
    const setFieldValue = vi.fn()

    const form = useEventForm({
      eventTypes,
      eventTypeField,
      requestId,
      setFieldValue,
      setFieldError: vi.fn(),
    })

    await vi.waitFor(() => {
      expect(get).toHaveBeenCalledWith('/requests/approved-events')
      expect(form.approvedRequests.value).toHaveLength(1)
    })

    expect(form.approvedRequests.value[0]).toMatchObject({
      id: '42',
      title: 'Approved Camp',
      startTime: '09:00',
      endTime: '12:00',
      venue: 'Community Hall',
    })

    form.applyApprovedRequest('42')
    expect(setFieldValue).toHaveBeenCalledWith('startDate', new Date(2026, 10, 27, 9, 0))
    expect(setFieldValue).toHaveBeenCalledWith('endDate', new Date(2026, 10, 27, 12, 0))
  })

  it('clears options and does not call the endpoint for direct types', () => {
    get.mockReset()
    const eventTypes = ref([
      { id: 'type-1', eventTypeName: 'Direct', description: '', isCustom: false },
    ])

    useEventForm({
      eventTypes,
      eventTypeField: ref('type-1'),
      requestId: ref('request-1'),
      setFieldValue: vi.fn(),
      setFieldError: vi.fn(),
    })

    expect(get).not.toHaveBeenCalled()
  })

  it('preserves the initial selected request in edit mode', async () => {
    get.mockResolvedValue({
      data: {
        succeeded: true,
        data: [{ id: 42, title: 'Approved Camp', venue: 'Community Hall' }],
      },
    })

    const setFieldValue = vi.fn()
    const eventTypes = ref([
      { id: 'type-1', eventTypeName: 'Community', description: '', isCustom: true },
    ])

    const form = useEventForm({
      eventTypes,
      eventTypeField: ref('type-1'),
      requestId: ref(''),
      initialRequestId: '77',
      setFieldValue,
      setFieldError: vi.fn(),
    })

    await vi.waitFor(() => {
      expect(setFieldValue).toHaveBeenCalledWith('requestId', '77')
    })

    expect(form.approvedRequests.value[0]).toMatchObject({
      id: '77',
      title: 'Request 77',
    })
  })
})
