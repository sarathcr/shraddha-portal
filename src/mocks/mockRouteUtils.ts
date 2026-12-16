import { mockHttpResponse, type MockHttpResponse } from './mockHttpResponse'
import type { ApiErrorDto } from '@/modules/finance/types/fundGroup.types'

/** Request bodies arrive as objects (interceptor) or JSON strings; anything else is empty */
export const parseJsonBody = <T>(body: unknown): Partial<T> => {
  if (typeof body !== 'string') return (body ?? {}) as Partial<T>
  try {
    return JSON.parse(body) as Partial<T>
  } catch {
    return {}
  }
}

export const isMethod = (method: string | undefined, expected: string): boolean =>
  (method ?? 'GET').toUpperCase() === expected

export const pathOf = (url: string): string => url.split('?')[0] ?? ''

export const queryParam = (url: string, name: string): string | null =>
  new URLSearchParams(url.split('?')[1] ?? '').get(name)

/** Decoded path segment counted from the end (0 = last) */
export const pathSegment = (url: string, fromEnd = 0): string =>
  decodeURIComponent(
    pathOf(url)
      .split('/')
      .filter(Boolean)
      .at(-1 - fromEnd) ?? '',
  )

/** Like a network response: a copy, so callers never hold the in-memory fixture state */
export const jsonResponse = (status: number, data: unknown): MockHttpResponse =>
  mockHttpResponse(status, data === null ? null : JSON.parse(JSON.stringify(data)))

export const apiError = (status: number, message: string): MockHttpResponse =>
  mockHttpResponse(status, { message } satisfies ApiErrorDto)

export const fieldErrors = (errors: Record<string, string[]>): MockHttpResponse =>
  mockHttpResponse(400, { message: 'Validation failed.', errors } satisfies ApiErrorDto)

export const fieldError = (field: string, message: string): MockHttpResponse =>
  fieldErrors({ [field]: [message] })

/**
 * The optional `search` query term, trimmed and lower-cased, or the `400` to return when it is
 * longer than 100 characters
 */
export const searchTerm = (url: string): { term: string } | { error: MockHttpResponse } => {
  const term = (queryParam(url, 'search') ?? '').trim()
  return term.length > 100
    ? { error: fieldError('search', 'Search must be at most 100 characters.') }
    : { term: term.toLowerCase() }
}

/** Case-insensitive contains on any of the values */
export const matchesSearch = (term: string, values: (string | null | undefined)[]): boolean =>
  !term || values.some((value) => (value ?? '').toLowerCase().includes(term))
