import axios from 'axios'
import type { ApiErrorDto } from '../types/fundGroup.types'

/** The `ApiErrorDto` message of an Axios error, else the error's own message, else the fallback */
export const getApiErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiErrorDto>(err)) {
    const message = err.response?.data?.message
    if (typeof message === 'string' && message.trim()) return message
  }
  return err instanceof Error && err.message ? err.message : fallback
}

export const getApiErrorStatus = (err: unknown): number | undefined =>
  axios.isAxiosError(err) ? err.response?.status : undefined

/** Field errors of a `400` as `{ field: firstMessage }`, or an empty object */
export const getApiFieldErrors = (err: unknown): Record<string, string> => {
  if (!axios.isAxiosError<ApiErrorDto>(err) || err.response?.status !== 400) return {}
  const errors = err.response.data?.errors ?? {}
  return Object.fromEntries(
    Object.entries(errors)
      .filter(([, messages]) => Array.isArray(messages) && messages.length)
      .map(([field, messages]) => [field, messages[0]!]),
  )
}
