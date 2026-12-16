import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useAuthStore } from '@/core/auth/authStore'
import { useProfile, resetSharedProfile } from './useProfile'
import { ProfileService, type UserResponseDto } from '../services/profileService'

vi.mock('../services/profileService', () => ({
  ProfileService: { getProfile: vi.fn(), updateProfile: vi.fn().mockResolvedValue(undefined) },
  resolveAvatarUrl: vi.fn((url: string | null) => url),
}))

// JWTs whose payload `sub` is the user id
const tokenFor = (sub: string) => `h.${btoa(JSON.stringify({ sub }))}.s`
const signIn = (id: string) => useAuthStore().setTokens(tokenFor(id), 'refresh')
const dto = (id: string, extra: Partial<UserResponseDto> = {}): UserResponseDto => ({
  id,
  name: `User ${id}`,
  employeeId: 'EMP001',
  email: `${id}@shraddha.com`,
  team: 'DotNet',
  teamId: '5',
  dob: '1995-05-15',
  avatarUrl: null,
  roles: [{ roleId: '7', roleName: 'AdminHR' }],
  isActive: true,
  ...extra,
})

const deferred = () => {
  let resolve!: (value: UserResponseDto) => void
  let reject!: (error: Error) => void
  const promise = new Promise<UserResponseDto>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const getProfile = vi.mocked(ProfileService.getProfile)

beforeEach(() => {
  setActivePinia(createPinia())
  resetSharedProfile()
  vi.clearAllMocks()
  getProfile.mockReset()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  signIn('a')
})

describe('shared profile load status', () => {
  it('goes from idle through loading to ready on first load', async () => {
    const request = deferred()
    getProfile.mockReturnValueOnce(request.promise)
    const { loadStatus, isLoading, fetchProfile } = useProfile()
    expect(loadStatus.value).toBe('idle')

    const pending = fetchProfile()
    expect(loadStatus.value).toBe('loading')
    expect(isLoading.value).toBe(true)

    request.resolve(dto('a'))
    await pending
    expect(loadStatus.value).toBe('ready')
    expect(isLoading.value).toBe(false)
  })

  it('shares one in-flight request and its status between callers', async () => {
    const request = deferred()
    getProfile.mockReturnValueOnce(request.promise)
    const header = useProfile()
    const first = header.fetchProfile()
    const page = useProfile()
    const second = page.fetchProfile()
    await nextTick()
    expect(page.loadStatus.value).toBe('loading')

    request.resolve(dto('a'))
    await Promise.all([first, second])
    expect(getProfile).toHaveBeenCalledTimes(1)
    expect(page.loadStatus.value).toBe('ready')
  })

  it('reports an error when the first load fails, without throwing', async () => {
    getProfile.mockRejectedValueOnce(new Error('down'))
    const { loadStatus, fetchProfile } = useProfile()
    await expect(fetchProfile()).resolves.toBeUndefined()
    expect(loadStatus.value).toBe('error')
  })

  it('reports an error when the response has no data', async () => {
    getProfile.mockResolvedValueOnce(undefined as unknown as UserResponseDto)
    const { loadStatus, fetchProfile } = useProfile()
    await fetchProfile()
    expect(loadStatus.value).toBe('error')
  })

  it('reports an error when the user cannot be identified', async () => {
    useAuthStore().setTokens('not-a-token', 'refresh')
    const { loadStatus, fetchProfile } = useProfile()
    await fetchProfile()
    expect(loadStatus.value).toBe('error')
    expect(getProfile).not.toHaveBeenCalled()
  })

  it('shows loading again on retry and recovers', async () => {
    getProfile.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(dto('a'))
    const { loadStatus, fetchProfile } = useProfile()
    await fetchProfile()
    const retry = fetchProfile(true)
    expect(loadStatus.value).toBe('loading')
    await retry
    expect(loadStatus.value).toBe('ready')
  })

  it('stays ready with its data during and after a failed background refresh', async () => {
    getProfile.mockResolvedValueOnce(dto('a'))
    const { profile, loadStatus, fetchProfile } = useProfile()
    await fetchProfile()

    const request = deferred()
    getProfile.mockReturnValueOnce(request.promise)
    const refresh = fetchProfile(true)
    expect(loadStatus.value).toBe('ready')
    request.reject(new Error('down'))
    await refresh
    expect(loadStatus.value).toBe('ready')
    expect(profile.name).toBe('User a')
  })

  it('ignores a stale response after a user switch and keeps the newer request', async () => {
    const stale = deferred()
    const fresh = deferred()
    getProfile.mockReturnValueOnce(stale.promise).mockReturnValueOnce(fresh.promise)
    const { profile, loadStatus, fetchProfile } = useProfile()
    const first = fetchProfile()

    // The new user's fetch starts before the user-change watcher has run
    signIn('b')
    const second = fetchProfile()
    await nextTick()
    stale.resolve(dto('a'))
    await first
    expect(loadStatus.value).toBe('loading')
    expect(profile.name).toBe('')

    const joined = fetchProfile()
    fresh.resolve(dto('b'))
    await Promise.all([second, joined])
    expect(getProfile).toHaveBeenCalledTimes(2)
    expect(loadStatus.value).toBe('ready')
    expect(profile.name).toBe('User b')
  })

  it('ignores a stale failure after the user signed out', async () => {
    const request = deferred()
    getProfile.mockReturnValueOnce(request.promise)
    const { loadStatus, fetchProfile } = useProfile()
    const pending = fetchProfile()
    useAuthStore().clearTokens()
    await nextTick()
    request.reject(new Error('down'))
    await pending
    expect(loadStatus.value).toBe('idle')
  })

  it('does not run two forced refreshes at once', async () => {
    const requests = [deferred(), deferred(), deferred()]
    requests.forEach((r) => getProfile.mockReturnValueOnce(r.promise))
    const { fetchProfile } = useProfile()
    const all = [fetchProfile(), fetchProfile(true), fetchProfile(true)]
    for (const [index, request] of requests.entries()) {
      await vi.waitFor(() => expect(getProfile).toHaveBeenCalledTimes(index + 1))
      request.resolve(dto('a'))
    }
    await Promise.all(all)
    expect(getProfile).toHaveBeenCalledTimes(3)
  })
})

describe('profile data from the server', () => {
  const load = async (extra: Partial<UserResponseDto> = {}) => {
    getProfile.mockResolvedValueOnce(dto('a', extra))
    const composable = useProfile()
    await composable.fetchProfile(true)
    return composable
  }
  const saved = { phoneNumber: '+91 90000 11111', joinedDate: '15-06-2020' }
  const unchanged = { name: 'User a', dob: null, joinedDate: null }

  it('maps the phone number and normalizes both dates', async () => {
    const { profile } = await load({ ...saved, dob: '15-05-1995' })
    expect(profile.phone).toBe('+91 90000 11111')
    expect(profile.joinedDate).toBe('2020-06-15')
    expect(profile.dob).toBe('1995-05-15')
  })

  it.each([undefined, null, ''])('substitutes nothing for fields given as %j', async (empty) => {
    const { profile } = await load({ phoneNumber: empty, joinedDate: empty, dob: empty as null })
    expect(profile.phone).toBe('')
    expect(profile.joinedDate).toBeNull()
    expect(profile.dob).toBeNull()
  })

  it('treats an impossible date as unavailable', async () => {
    const { profile, loadStatus } = await load({ joinedDate: '31-02-2020' })
    expect(profile.joinedDate).toBeNull()
    expect(loadStatus.value).toBe('ready')
  })

  it('drops held values that a reload no longer returns', async () => {
    await load(saved)
    const { profile } = await load()
    expect(profile.phone).toBe('')
    expect(profile.joinedDate).toBeNull()
  })

  it('shows saved edits straight away', async () => {
    const { profile, updateProfile } = await load(saved)
    await updateProfile({ ...unchanged, phone: '', joinedDate: new Date(2021, 0, 2) })
    expect(profile.phone).toBe('')
    expect(profile.joinedDate).toBe('2021-01-02')
    expect(profile.rawUserData).toMatchObject({ phoneNumber: '', joinedDate: '2021-01-02' })
  })

  it('keeps the previous values when a save fails', async () => {
    const { profile, updateProfile } = await load(saved)
    vi.mocked(ProfileService.updateProfile).mockRejectedValueOnce(new Error('rejected'))
    const edits = { ...unchanged, name: 'Other', phone: '1', joinedDate: new Date(2021, 0, 2) }
    await expect(updateProfile(edits)).rejects.toThrow('rejected')
    expect(profile).toMatchObject({
      name: 'User a',
      phone: '+91 90000 11111',
      joinedDate: '2020-06-15',
    })
  })

  it('does not carry values over to another user', async () => {
    const { profile, fetchProfile } = await load(saved)
    useAuthStore().clearTokens()
    await nextTick()
    expect(profile.phone).toBe('')
    expect(profile.joinedDate).toBeNull()

    signIn('b')
    getProfile.mockResolvedValueOnce(dto('b'))
    await fetchProfile()
    expect(profile.phone).toBe('')
  })

  it('keeps the profile on refresh when the API id differs from the token subject', async () => {
    getProfile.mockResolvedValue(dto('1'))
    const { loadStatus, fetchProfile } = useProfile()
    await fetchProfile()
    const refresh = fetchProfile(true)
    expect(loadStatus.value).toBe('ready')
    await refresh
  })
})
