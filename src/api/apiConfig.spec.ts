import { afterEach, describe, it, expect, vi } from 'vitest'
import axios, { AxiosError, AxiosHeaders } from 'axios'
import { setupInterceptors } from './interceptors'
import {
  normalizeUrl,
  SECURITY_API_BASE_URL,
  COMMITTEE_API_BASE_URL,
  APPROVAL_API_BASE_URL,
  FINANCE_API_BASE_URL,
  SECURITY_SERVICE_BASE_URL,
} from './apiConfig'
import { api, approvalApi, committeeApi, financeApi } from '@/shared/constants'

const authStore = vi.hoisted(() => ({
  accessToken: 'old-access-token',
  refreshToken: 'refresh-token',
  setTokens: vi.fn<(accessToken: string, refreshToken: string) => void>(),
  clearTokens: vi.fn(),
}))

vi.mock('@/core/auth/authStore', () => ({ useAuthStore: () => authStore }))

describe('apiConfig', () => {
  afterEach(() => vi.restoreAllMocks())
  it('removes trailing slashes from configured service roots', () => {
    expect(normalizeUrl('https://example.com/api/finance///')).toBe(
      'https://example.com/api/finance',
    )
    expect(normalizeUrl('')).toBe('')
    expect(normalizeUrl(undefined)).toBe('')
  })

  it('uses each complete environment API root exactly once', () => {
    expect(SECURITY_API_BASE_URL).toMatch(/\/api\/authorization$/)
    expect(COMMITTEE_API_BASE_URL).toMatch(/\/api\/committee$/)
    expect(APPROVAL_API_BASE_URL).toMatch(/\/api\/authorization\/approvals$/)
    expect(FINANCE_API_BASE_URL).toMatch(/\/api\/finance$/)
    expect(SECURITY_SERVICE_BASE_URL).toBe(
      SECURITY_API_BASE_URL.replace(/\/api\/authorization$/, '').replace(
        /-gateway\./,
        '-security.',
      ),
    )
  })

  it('composes service requests from their matching client base exactly once', () => {
    expect(api.getUri({ url: '/users' })).toBe(`${SECURITY_API_BASE_URL}/users`)
    expect(committeeApi.getUri({ url: '/pagination' })).toBe(`${COMMITTEE_API_BASE_URL}/pagination`)
    expect(approvalApi.getUri({ url: '/requests/7' })).toBe(`${APPROVAL_API_BASE_URL}/requests/7`)
    expect(financeApi.getUri({ url: '/monthly' })).toBe(`${FINANCE_API_BASE_URL}/monthly`)
  })

  it('uses the Security refresh route for a Finance request and retries with the new token', async () => {
    authStore.setTokens.mockImplementation((accessToken, refreshToken) => {
      authStore.accessToken = accessToken
      authStore.refreshToken = refreshToken
    })
    let attempts = 0
    const client = axios.create({
      baseURL: FINANCE_API_BASE_URL,
      adapter: async (config) => {
        attempts += 1
        const response = {
          data: {},
          status: attempts === 1 ? 401 : 200,
          statusText: attempts === 1 ? 'Unauthorized' : 'OK',
          headers: new AxiosHeaders(),
          config,
        }
        if (response.status === 401) {
          throw new AxiosError(
            'Unauthorized',
            AxiosError.ERR_BAD_REQUEST,
            config,
            undefined,
            response,
          )
        }
        return response
      },
    })
    const refresh = vi.spyOn(axios, 'post').mockResolvedValue({
      data: { accessToken: 'new-access-token', refreshToken: 'new-refresh-token' },
    })
    setupInterceptors(client)

    const result = await client.get('/monthly')

    expect(refresh).toHaveBeenCalledWith(`${SECURITY_API_BASE_URL}/refresh-token`, {
      refreshToken: 'refresh-token',
    })
    expect(result.config.headers.Authorization).toBe('Bearer new-access-token')
    expect(authStore.setTokens).toHaveBeenCalledWith('new-access-token', 'new-refresh-token')
    expect(attempts).toBe(2)
  })
})
