import axios from 'axios'

interface ApiErrorBody {
  message?: string | null
  errorValue?: string | null
  errors?: unknown
}

function firstError(errors: unknown): string | null {
  if (Array.isArray(errors)) {
    const first: unknown = errors.find((e) => typeof e === 'string' && e.trim())
    return typeof first === 'string' ? first : null
  }
  // ASP.NET validation problem details: { errors: { Field: ['message'] } }
  if (errors && typeof errors === 'object') {
    return firstError(Object.values(errors).flat())
  }
  return null
}

/** The message the API returned for a failed call, or `fallback` when it sent none. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined
    return body?.message || body?.errorValue || firstError(body?.errors) || fallback
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

/** The caller or the request's state no longer allows the action, so the screen is out of date. */
export function isStaleActionError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false
  const status = error.response?.status
  return status === 403 || status === 422
}

/** The request was deleted, or the caller may no longer change it. */
export function isGoneError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false
  const status = error.response?.status
  return status === 403 || status === 404
}
