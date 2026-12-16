import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { makeHttpError } from '@/test/requestFactories'
import { getApiErrorMessage, isStaleActionError } from './apiError'

const withBody = (data: unknown): AxiosError => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new AxiosError('failed', 'ERR', config, undefined, {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config,
    data,
  })
}

describe('getApiErrorMessage', () => {
  it('prefers the API message', () => {
    expect(getApiErrorMessage(makeHttpError(422, 'No president'), 'fallback')).toBe('No president')
  })

  it('reads errorValue and validation error lists', () => {
    expect(getApiErrorMessage(withBody({ errorValue: 'Bad value' }), 'fallback')).toBe('Bad value')
    expect(getApiErrorMessage(withBody({ errors: ['First', 'Second'] }), 'fallback')).toBe('First')
    expect(getApiErrorMessage(withBody({ errors: { Title: ['Required'] } }), 'fallback')).toBe(
      'Required',
    )
  })

  it('falls back when the API sends no message', () => {
    expect(getApiErrorMessage(makeHttpError(500), 'fallback')).toBe('fallback')
    expect(getApiErrorMessage('nope', 'fallback')).toBe('fallback')
  })

  it('uses the message of a plain error', () => {
    expect(getApiErrorMessage(new Error('Boom'), 'fallback')).toBe('Boom')
  })
})

describe('isStaleActionError', () => {
  it('is true only for HTTP 403 and 422', () => {
    expect(isStaleActionError(makeHttpError(403))).toBe(true)
    expect(isStaleActionError(makeHttpError(422))).toBe(true)
    expect(isStaleActionError(makeHttpError(500))).toBe(false)
    expect(isStaleActionError(new Error('network'))).toBe(false)
  })
})
