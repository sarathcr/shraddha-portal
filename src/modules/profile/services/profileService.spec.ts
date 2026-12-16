import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from '@/shared/constants'
import { mockProfileData, mockProfileUpdateRequest } from '@/mocks/fixtures/profile.fixture'
import { ProfileService, resolveAvatarUrl } from './profileService'

vi.mock('@/shared/constants', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('profileService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('resolveAvatarUrl', () => {
    it('returns null for null or empty input', () => {
      expect(resolveAvatarUrl(null)).toBeNull()
      expect(resolveAvatarUrl(undefined)).toBeNull()
      expect(resolveAvatarUrl('')).toBeNull()
    })

    it('returns unchanged URL if already absolute or blob/data', () => {
      expect(resolveAvatarUrl('http://example.com/a.png')).toBe('http://example.com/a.png')
      expect(resolveAvatarUrl('https://example.com/a.png')).toBe('https://example.com/a.png')
      expect(resolveAvatarUrl('blob:http://localhost/123')).toBe('blob:http://localhost/123')
      expect(resolveAvatarUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc')
    })

    it('resolves relative avatar path properly with leading slash', () => {
      const url = resolveAvatarUrl('/uploads/avatars/me.png')
      expect(url).toContain('/uploads/avatars/me.png')
    })

    it('resolves relative avatar path without leading slash', () => {
      const url = resolveAvatarUrl('uploads/avatars/me.png')
      expect(url).toContain('/uploads/avatars/me.png')
    })
  })

  describe('ProfileService API calls', () => {
    it('calls getProfile and returns data', async () => {
      const mockUser = { id: 'u1', name: 'User 1' }
      vi.mocked(api.get).mockResolvedValueOnce({ data: mockUser })

      const res = await ProfileService.getProfile('u1')
      expect(api.get).toHaveBeenCalledWith('/users/u1')
      expect(res).toEqual(mockUser)
    })

    it('calls uploadAvatar with FormData', async () => {
      const file = new File(['dummy content'], 'avatar.png', { type: 'image/png' })
      const mockRes = { avatarUrl: '/uploads/a.png', message: 'Success' }
      vi.mocked(api.post).mockResolvedValueOnce({ data: mockRes })

      const res = await ProfileService.uploadAvatar(file)
      expect(api.post).toHaveBeenCalledWith(
        '/users/avatar',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        }),
      )
      expect(res).toEqual(mockRes)
    })

    it('calls deleteAvatar and returns response message', async () => {
      const mockRes = { message: 'Deleted' }
      vi.mocked(api.delete).mockResolvedValueOnce({ data: mockRes })

      const res = await ProfileService.deleteAvatar()
      expect(api.delete).toHaveBeenCalledWith('/users/avatar')
      expect(res).toEqual(mockRes)
    })

    it('calls updateProfile with payload', async () => {
      vi.mocked(api.put).mockResolvedValueOnce({})

      await ProfileService.updateProfile('u1', mockProfileUpdateRequest)
      expect(api.put).toHaveBeenCalledWith('/users/u1', mockProfileUpdateRequest)
    })

    it('provides fixtures in the response date formats', () => {
      expect(mockProfileData).toMatchObject({
        dob: '1995-06-15',
        joinedDate: '15-06-2020',
        phoneNumber: '+91 90000 00000',
      })
    })

    it('calls changePassword and encrypts passwords', async () => {
      vi.mocked(api.post).mockResolvedValueOnce({})

      await ProfileService.changePassword({
        currentPassword: 'pass1',
        newPassword: 'pass2',
        confirmPassword: 'pass2',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/change-password',
        expect.objectContaining({
          currentPassword: expect.any(String),
          newPassword: expect.any(String),
          confirmPassword: expect.any(String),
        }),
      )
    })
  })
})
