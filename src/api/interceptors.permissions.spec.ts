import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/core/auth/authStore'
import { mockPermissionsChangedError } from '@/mocks/fixtures/livePermissionRefresh.fixture'
import { setupInterceptors } from './interceptors'

const mocks = vi.hoisted(() => ({ resolveToken: vi.fn(), push: vi.fn() }))

vi.mock('@/core/permissions/permissionSync', () => ({
  resolveTokenAfterStaleSignal: mocks.resolveToken,
}))
vi.mock('@/core/router', () => ({ default: { push: mocks.push } }))
vi.mock('@/core/permissions/permissionStore', () => ({
  usePermissionStore: () => ({ clearPermissions: vi.fn() }),
}))

type Reply = { status: number; data?: unknown }

/** An Axios instance whose adapter answers each call from `replies` and records its headers. */
const createScriptedApi = (replies: Reply[]) => {
  const sent: string[] = []
  const instance: AxiosInstance = axios.create({
    adapter: async (config: InternalAxiosRequestConfig) => {
      sent.push(String(config.headers.Authorization))
      const reply = replies.shift() ?? { status: 200, data: { ok: true } }
      const response = {
        data: reply.data ?? null,
        status: reply.status,
        statusText: '',
        headers: {},
        config,
      }
      if (reply.status >= 400) {
        throw new AxiosError('failed', String(reply.status), config, undefined, response)
      }
      return response
    },
  })
  setupInterceptors(instance)
  return { instance, sent }
}

const stale: Reply = { status: 403, data: mockPermissionsChangedError }
const forbidden: Reply = { status: 403, data: { message: 'Forbidden' } }

describe('stale-permission response handling', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false')
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore().setTokens('jwt-v1', 'refresh-1')
    mocks.resolveToken.mockImplementation(async () => {
      useAuthStore().setAccessToken('jwt-v2')
      return 'jwt-v2'
    })
  })

  afterEach(() => vi.unstubAllEnvs())

  it('refreshes and retries once with the new token, returning the retry response', async () => {
    const { instance, sent } = createScriptedApi([stale, { status: 200, data: { items: [1] } }])

    const response = await instance.get('/events')

    expect(response.data).toEqual({ items: [1] })
    expect(mocks.resolveToken).toHaveBeenCalledWith('jwt-v1')
    expect(sent).toEqual(['Bearer jwt-v1', 'Bearer jwt-v2'])
  })

  it('returns an ordinary 403 from the retry to the caller', async () => {
    const { instance } = createScriptedApi([stale, forbidden])

    await expect(instance.delete('/committee/1')).rejects.toMatchObject({
      response: { status: 403, data: { message: 'Forbidden' } },
    })
    expect(mocks.resolveToken).toHaveBeenCalledTimes(1)
  })

  it('rejects a repeated stale signal on the retry without refreshing again', async () => {
    const { instance, sent } = createScriptedApi([stale, stale])

    await expect(instance.get('/events')).rejects.toMatchObject({
      response: { status: 403, data: mockPermissionsChangedError },
    })
    expect(mocks.resolveToken).toHaveBeenCalledTimes(1)
    expect(sent).toHaveLength(2)
  })

  it('leaves an ordinary 403 untouched', async () => {
    const { instance, sent } = createScriptedApi([forbidden])

    await expect(instance.get('/events')).rejects.toMatchObject({ response: { status: 403 } })
    expect(mocks.resolveToken).not.toHaveBeenCalled()
    expect(sent).toHaveLength(1)
  })

  it('rejects with the original error and does not retry when the refresh fails', async () => {
    mocks.resolveToken.mockRejectedValueOnce(new Error('refresh failed'))
    const { instance, sent } = createScriptedApi([stale])

    await expect(instance.get('/events')).rejects.toMatchObject({
      response: { status: 403, data: mockPermissionsChangedError },
    })
    expect(sent).toHaveLength(1)
  })

  it('lets concurrent stale responses each wait for the shared refresh', async () => {
    let release: (token: string) => void = () => {}
    const shared = new Promise<string>((resolve) => (release = resolve))
    mocks.resolveToken.mockReturnValue(shared)
    const { instance } = createScriptedApi([stale, stale, stale])

    const calls = [instance.get('/a'), instance.get('/b'), instance.get('/c')]
    await vi.waitFor(() => expect(mocks.resolveToken).toHaveBeenCalledTimes(3))
    useAuthStore().setAccessToken('jwt-v2')
    release('jwt-v2')

    const responses = await Promise.all(calls)
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200])
  })

  it('keeps the 401 refresh-token flow and does not refresh permissions', async () => {
    const post = vi
      .spyOn(axios, 'post')
      .mockResolvedValueOnce({ data: { accessToken: 'jwt-401', refreshToken: 'refresh-2' } })
    const { instance, sent } = createScriptedApi([{ status: 401 }, { status: 200, data: 'ok' }])

    await expect(instance.get('/events')).resolves.toMatchObject({ data: 'ok' })

    expect(post).toHaveBeenCalledWith(expect.stringMatching(/\/refresh-token$/), {
      refreshToken: 'refresh-1',
    })
    expect(mocks.resolveToken).not.toHaveBeenCalled()
    expect(sent.at(-1)).toBe('Bearer jwt-401')
    expect(useAuthStore().refreshToken).toBe('refresh-2')
  })

  it('ends the session when a 401 arrives without a refresh token', async () => {
    useAuthStore().setTokens('jwt-v1', '')
    const { instance } = createScriptedApi([{ status: 401 }])

    await expect(instance.get('/events')).rejects.toMatchObject({ response: { status: 401 } })
    expect(useAuthStore().accessToken).toBeNull()
    expect(mocks.push).toHaveBeenCalledWith('/login')
  })

  it('ends the session when the refresh-token call fails', async () => {
    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('expired'))
    const { instance } = createScriptedApi([{ status: 401 }])

    await expect(instance.get('/events')).rejects.toThrow('expired')
    expect(useAuthStore().accessToken).toBeNull()
    expect(mocks.push).toHaveBeenCalledWith('/login')
  })

  it('queues concurrent 401s behind one refresh-token call', async () => {
    let release: () => void = () => {}
    const post = vi.spyOn(axios, 'post').mockReturnValueOnce(
      new Promise((resolve) => {
        release = () => resolve({ data: { accessToken: 'jwt-401', refreshToken: 'refresh-2' } })
      }),
    )
    const { instance, sent } = createScriptedApi([{ status: 401 }, { status: 401 }])

    const calls = [instance.get('/a'), instance.get('/b')]
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    await new Promise((resolve) => setTimeout(resolve, 0))
    release()

    await expect(Promise.all(calls)).resolves.toHaveLength(2)
    expect(post).toHaveBeenCalledTimes(1)
    expect(sent.slice(-2)).toEqual(['Bearer jwt-401', 'Bearer jwt-401'])
  })
})
