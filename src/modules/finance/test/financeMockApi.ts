/** API and permission fakes for finance specs; no view imports, so `vi.mock` factories can load it */
import { AxiosError, AxiosHeaders } from 'axios'
import { computed } from 'vue'
import { isMockHttpResponse, matchMockRoute } from '@/mocks/mockRegistry'

type Body = unknown
const call = async (method: string, url: string, body?: Body) => {
  const mockUrl = url === '/pagination' ? '/committee/pagination' : url
  const result = await matchMockRoute(mockUrl, method, body)
  if (result === undefined) throw new Error(`No mock route for ${method} ${url}`)
  const status = isMockHttpResponse(result) ? result.status : 200
  const data = isMockHttpResponse(result) ? result.data : result
  if (status >= 400) {
    const message = (data as { message?: string } | null)?.message ?? 'Error'
    throw new AxiosError(message, 'ERR_BAD_REQUEST', undefined, undefined, {
      status,
      statusText: 'Error',
      data,
      headers: {},
      config: { headers: new AxiosHeaders() },
    })
  }
  return { data, status }
}

/** Drop-in for `api` / `committeeApi` from `@/shared/constants` */
export const mockApi = {
  get: (url: string) => call('GET', url),
  post: (url: string, body?: Body) => call('POST', url, body),
  put: (url: string, body?: Body) => call('PUT', url, body),
  delete: (url: string) => call('DELETE', url),
}

/** Mutable Finance permissions for `useModulePermissions` mocks */
export const financePerms = { create: true, update: true, delete: true }
export const mockModulePermissions = () => ({
  canRead: computed(() => true),
  canCreate: computed(() => financePerms.create),
  canUpdate: computed(() => financePerms.update),
  canDelete: computed(() => financePerms.delete),
})
