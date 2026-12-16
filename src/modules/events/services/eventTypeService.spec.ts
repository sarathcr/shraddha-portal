import axios from 'axios'
import { describe, expect, it } from 'vitest'
import { normalizeEventTypeApiError } from './eventTypeService'

describe('normalizeEventTypeApiError', () => {
  it('returns a backend ProblemDetails detail for duplicate Event Type names', () => {
    const error = new axios.AxiosError(
      'Request failed',
      axios.AxiosError.ERR_BAD_REQUEST,
      undefined,
      undefined,
      {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: {} as never,
        data: {
          type: 'https://tools.ietf.org/html/rfc9110#section-15.5.20',
          title: 'CreateEventTypeAsync',
          status: 422,
          detail: "'EventType Name': Diwali already exists",
        },
      },
    )

    expect(normalizeEventTypeApiError(error, 'Failed to create event type.')).toBe(
      "'EventType Name': Diwali already exists",
    )
  })

  it('does not expose an operation title when no useful detail or message is returned', () => {
    const error = new axios.AxiosError(
      'Request failed',
      axios.AxiosError.ERR_BAD_REQUEST,
      undefined,
      undefined,
      {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: {} as never,
        data: { title: 'CreateEventTypeAsync', status: 422 },
      },
    )

    expect(normalizeEventTypeApiError(error, 'Failed to create event type.')).toBe(
      'Failed to create event type.',
    )
  })

  it('shows errorValue before the generic backend detail', () => {
    const error = new axios.AxiosError(
      'Request failed',
      axios.AxiosError.ERR_BAD_REQUEST,
      undefined,
      undefined,
      {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: {} as never,
        data: {
          detail: 'CreateEventTypeAsync',
          errorValue: 'EventType Name: Custom already exists.',
          exceptionDetail: 'Internal exception details',
        },
      },
    )

    expect(normalizeEventTypeApiError(error, 'Failed to create event type.')).toBe(
      'EventType Name: Custom already exists.',
    )
  })
})
