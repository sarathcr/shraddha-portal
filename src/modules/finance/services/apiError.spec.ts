import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { getApiErrorMessage, getApiErrorStatus, getApiFieldErrors } from './apiError'

const axiosError = (status: number, data: unknown): AxiosError =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: 'Error',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  })

describe('apiError helpers', () => {
  it('prefers the ApiErrorDto message and exposes the status', () => {
    const err = axiosError(409, { message: 'Committee 2025 is inactive.' })
    expect(getApiErrorMessage(err, 'fallback')).toBe('Committee 2025 is inactive.')
    expect(getApiErrorStatus(err)).toBe(409)
  })

  it('falls back to the error message, then the fallback', () => {
    expect(getApiErrorMessage(axiosError(500, { message: ' ' }), 'fallback')).toBe('Request failed')
    expect(getApiErrorMessage(new Error('boom'), 'fallback')).toBe('boom')
    expect(getApiErrorMessage('nope', 'fallback')).toBe('fallback')
    expect(getApiErrorStatus(new Error('x'))).toBeUndefined()
  })

  it('maps 400 field errors to their first message', () => {
    const err = axiosError(400, {
      message: 'Validation failed.',
      errors: { name: ['Duplicate', 'Second'], description: [] },
    })
    expect(getApiFieldErrors(err)).toEqual({ name: 'Duplicate' })
    expect(getApiFieldErrors(axiosError(400, { message: 'x' }))).toEqual({})
    expect(getApiFieldErrors(axiosError(409, { errors: { name: ['x'] } }))).toEqual({})
    expect(getApiFieldErrors(new Error('x'))).toEqual({})
  })
})
