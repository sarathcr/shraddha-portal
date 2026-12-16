import { describe, expect, it } from 'vitest'
import { isPermissionsChangedError } from './permissionsChanged'
import { mockPermissionsChangedError } from '@/mocks/fixtures/livePermissionRefresh.fixture'

const httpError = (status: number, data: unknown) => ({ response: { status, data } })

describe('isPermissionsChangedError', () => {
  it('detects the documented 403 PERMISSIONS_CHANGED / 4031 body', () => {
    expect(isPermissionsChangedError(httpError(403, mockPermissionsChangedError))).toBe(true)
  })

  it('accepts either the errorCode or the businessError field alone', () => {
    expect(isPermissionsChangedError(httpError(403, { errorCode: 'PERMISSIONS_CHANGED' }))).toBe(
      true,
    )
    expect(isPermissionsChangedError(httpError(403, { businessError: 4031 }))).toBe(true)
    expect(isPermissionsChangedError(httpError(403, { businessError: '4031' }))).toBe(true)
  })

  it('detects the body wrapped one data level down', () => {
    expect(isPermissionsChangedError(httpError(403, { data: mockPermissionsChangedError }))).toBe(
      true,
    )
  })

  it('ignores an ordinary 403', () => {
    expect(isPermissionsChangedError(httpError(403, { message: 'Forbidden' }))).toBe(false)
    expect(isPermissionsChangedError(httpError(403, 'Forbidden'))).toBe(false)
    expect(isPermissionsChangedError(httpError(403, { businessError: 4030 }))).toBe(false)
  })

  it('ignores the signal on any status other than 403', () => {
    expect(isPermissionsChangedError(httpError(401, mockPermissionsChangedError))).toBe(false)
    expect(isPermissionsChangedError(httpError(500, mockPermissionsChangedError))).toBe(false)
  })

  it('ignores network errors and non-errors', () => {
    expect(isPermissionsChangedError({ message: 'Network Error', response: undefined })).toBe(false)
    expect(isPermissionsChangedError(new Error('offline'))).toBe(false)
    expect(isPermissionsChangedError(null)).toBe(false)
  })
})
