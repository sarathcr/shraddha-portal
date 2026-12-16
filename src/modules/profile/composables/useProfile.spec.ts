import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useAuthStore } from '@/core/auth/authStore'
import { useProfile, resetSharedProfile, filterDisplayRoles } from './useProfile'
import { ProfileService } from '../services/profileService'

vi.mock('../services/profileService', () => ({
  ProfileService: {
    getProfile: vi.fn(),
    uploadAvatar: vi
      .fn()
      .mockResolvedValue({ avatarUrl: '/uploads/avatars/new-avatar.png', message: 'Success' }),
    deleteAvatar: vi.fn().mockResolvedValue({ message: 'Deleted' }),
    updateProfile: vi.fn().mockResolvedValue(undefined),
    changePassword: vi.fn().mockResolvedValue(undefined),
  },
  resolveAvatarUrl: vi.fn((url: string | null) =>
    url ? `https://dev-shraddhaportal-gateway.runasp.net${url}` : null,
  ),
}))

describe('useProfile Composable', () => {
  let profileComposable: ReturnType<typeof useProfile>

  beforeEach(() => {
    setActivePinia(createPinia())
    resetSharedProfile()
    vi.clearAllMocks()
    profileComposable = useProfile()
    profileComposable.profile.id = '123'
    profileComposable.profile.rawUserData = {
      id: '123',
      name: 'System Administrator',
      employeeId: 'EMP001',
      email: 'admin@shraddha.com',
      team: 'DotNet',
      teamId: '5',
      dob: '1995-05-15',
      avatarUrl: null,
      roles: [{ roleId: '7', roleName: 'AdminHR' }],
      isActive: true,
    }
    global.URL.createObjectURL = vi.fn((file: Blob) => `blob:mock-url-${file.size}`)
    global.URL.revokeObjectURL = vi.fn()
  })

  it('initializes with default profile state', () => {
    const { profile, isEditProfileOpen, isChangePasswordOpen } = profileComposable
    // No made-up identity: empty until the signed-in user's profile is loaded
    expect(profile.name).toBe('')
    expect(profile.email).toBe('')
    expect(profile.role).toBe('')
    expect(profile.roles).toEqual([])
    expect(profile.phone).toBe('')
    expect(profile.dob).toBeNull()
    expect(profile.joinedDate).toBeNull()
    expect(profile.avatarUrl).toBeNull()
    expect(isEditProfileOpen.value).toBe(false)
    expect(isChangePasswordOpen.value).toBe(false)
  })

  describe('Avatar Validation & Upload', () => {
    beforeEach(() => {
      // jsdom never loads images, so make every preload succeed
      vi.stubGlobal(
        'Image',
        class {
          onload: (() => void) | null = null
          set src(_url: string) {
            queueMicrotask(() => this.onload?.())
          }
        },
      )
    })
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('validates correct image types and sizes', () => {
      const validPng = new File(['dummy content'], 'avatar.png', { type: 'image/png' })
      const result = profileComposable.validateAvatar(validPng)
      expect(result.valid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it('rejects unsupported file formats', () => {
      const pdfFile = new File(['dummy content'], 'document.pdf', { type: 'application/pdf' })
      const result = profileComposable.validateAvatar(pdfFile)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Only PNG, JPG, or JPEG images are supported.')
    })

    it('rejects files larger than 2MB', () => {
      // 3MB buffer
      const largeBlob = new Blob([new Uint8Array(3 * 1024 * 1024)], { type: 'image/jpeg' })
      const largeFile = new File([largeBlob], 'heavy.jpg', { type: 'image/jpeg' })
      const result = profileComposable.validateAvatar(largeFile)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Image size must be less than 2MB.')
    })

    it('handles successful avatar upload and sets resolved URL after backend call', async () => {
      const validJpg = new File(['photo content'], 'photo.jpg', { type: 'image/jpeg' })
      const result = await profileComposable.handleAvatarUpload(validJpg)

      expect(result.valid).toBe(true)
      expect(ProfileService.uploadAvatar).toHaveBeenCalledWith(validJpg)
      expect(profileComposable.profile.avatarUrl).toBe(
        'https://dev-shraddhaportal-gateway.runasp.net/uploads/avatars/new-avatar.png',
      )
    })

    it('revokes previous object URL when uploading a second avatar', async () => {
      const file1 = new File(['1'], '1.png', { type: 'image/png' })
      const file2 = new File(['2'], '2.png', { type: 'image/png' })

      await profileComposable.handleAvatarUpload(file1)
      await profileComposable.handleAvatarUpload(file2)
      expect(global.URL.revokeObjectURL).toHaveBeenCalled()
    })

    it('keeps the preview when the uploaded image cannot be loaded', async () => {
      vi.stubGlobal(
        'Image',
        class {
          onerror: (() => void) | null = null
          set src(_url: string) {
            queueMicrotask(() => this.onerror?.())
          }
        },
      )
      const file = new File(['photo'], 'photo.jpg', { type: 'image/jpeg' })
      await profileComposable.handleAvatarUpload(file)
      expect(profileComposable.profile.avatarUrl).toMatch(/^blob:/)
    })

    it('does not update avatarUrl when validation fails', async () => {
      const invalidFile = new File(['text'], 'text.txt', { type: 'text/plain' })
      const result = await profileComposable.handleAvatarUpload(invalidFile)

      expect(result.valid).toBe(false)
      expect(profileComposable.profile.avatarUrl).toBeNull()
      expect(ProfileService.uploadAvatar).not.toHaveBeenCalled()
    })
  })

  describe('Update Profile & DOB Normalization', () => {
    it('updates profile name, phone, and formats Date object DOB', async () => {
      profileComposable.isEditProfileOpen.value = true
      const newDob = new Date(1992, 9, 24) // 24-10-1992

      await profileComposable.updateProfile({
        name: 'Jane Doe',
        phone: '+91 91234 56789',
        dob: newDob,
        joinedDate: null,
      })

      expect(profileComposable.profile.name).toBe('Jane Doe')
      expect(profileComposable.profile.phone).toBe('+91 91234 56789')
      expect(profileComposable.profile.dob).toBe('1992-10-24')
      expect(profileComposable.isEditProfileOpen.value).toBe(false)
    })

    it('updates the joining date', async () => {
      await profileComposable.updateProfile({
        name: 'John Smith',
        phone: '+91 99999 88888',
        dob: null,
        joinedDate: new Date(2020, 5, 15),
      })

      expect(profileComposable.profile.joinedDate).toBe('2020-06-15')
    })

    it('clears the joining date when the picker is empty', async () => {
      await profileComposable.updateProfile({
        name: 'No Joining Date',
        phone: '+91 99999 00000',
        dob: new Date(1995, 4, 15),
        joinedDate: null,
      })

      expect(profileComposable.profile.joinedDate).toBeNull()
    })

    it('correctly parses DD-MM-YYYY string to Date via getParsedDOB', () => {
      profileComposable.profile.dob = '15-05-1995'
      const parsed = profileComposable.getParsedDOB()

      expect(parsed).toBeInstanceOf(Date)
      expect(parsed?.getDate()).toBe(15)
      expect(parsed?.getMonth()).toBe(4) // 0-indexed month
      expect(parsed?.getFullYear()).toBe(1995)
    })

    it('parses the joining date via getParsedJoinedDate', () => {
      profileComposable.profile.joinedDate = '2020-06-15'
      expect(profileComposable.getParsedJoinedDate()).toEqual(new Date(2020, 5, 15))
    })
  })

  describe('Change Password Logic', () => {
    it('returns error when current password is empty', async () => {
      const result = await profileComposable.changePassword('   ', 'newpass123', 'newpass123')
      expect(result.success).toBe(false)
      expect(result.message).toBe('Current password is required.')
    })

    it('returns error when new password is too short', async () => {
      const result = await profileComposable.changePassword('current123', 'short', 'short')
      expect(result.success).toBe(false)
      expect(result.message).toBe('New password must be at least 6 characters long.')
    })

    it('returns error when confirm password does not match new password', async () => {
      const result = await profileComposable.changePassword(
        'current123',
        'password123',
        'different123',
      )
      expect(result.success).toBe(false)
      expect(result.message).toBe('New password and confirm password do not match.')
    })

    it('successfully changes password when inputs are valid', async () => {
      profileComposable.isChangePasswordOpen.value = true
      const result = await profileComposable.changePassword(
        'current123',
        'password123',
        'password123',
      )

      expect(result.success).toBe(true)
      expect(result.message).toBe('Password updated successfully.')
      expect(profileComposable.isChangePasswordOpen.value).toBe(false)
      expect(ProfileService.changePassword).toHaveBeenCalledWith({
        currentPassword: 'current123',
        newPassword: 'password123',
        confirmPassword: 'password123',
      })
    })

    it('displays every role in fetchProfile, NormalUser last', async () => {
      const authStore = useAuthStore()
      authStore.setTokens('dummy.eyJzdWIiOiIxIn0.sig', 'refresh')

      vi.spyOn(ProfileService, 'getProfile').mockResolvedValueOnce({
        id: '1',
        name: 'System Administrator',
        employeeId: 'EMP001',
        email: 'admin@shraddha.com',
        team: 'DotNet',
        teamId: '5',
        dob: '1995-05-15',
        avatarUrl: null,
        roles: [
          { roleId: '1', roleName: 'NormalUser' },
          { roleId: '7', roleName: 'AdminHR' },
          { roleId: '2', roleName: 'President' },
        ],
        isActive: true,
      })

      await profileComposable.fetchProfile(true)

      expect(profileComposable.displayRoles.value).toEqual(['AdminHR', 'President', 'NormalUser'])
      expect(profileComposable.profile.roles).toEqual(['AdminHR', 'President', 'NormalUser'])
      expect(profileComposable.profile.role).toBe('AdminHR, President, NormalUser')
    })

    it('shows NormalUser when it is the only role, matching the users table', async () => {
      const authStore = useAuthStore()
      authStore.setTokens('dummy.eyJzdWIiOiIxIn0.sig', 'refresh')

      vi.spyOn(ProfileService, 'getProfile').mockResolvedValueOnce({
        id: '2',
        name: 'Regular Employee',
        employeeId: 'EMP002',
        email: 'employee@shraddha.com',
        team: 'QA',
        teamId: '2',
        dob: '1998-01-01',
        avatarUrl: null,
        roles: [{ roleId: '1', roleName: 'NormalUser' }],
        isActive: true,
      })

      await profileComposable.fetchProfile(true)

      expect(profileComposable.displayRoles.value).toEqual(['NormalUser'])
      expect(profileComposable.profile.roles).toEqual(['NormalUser'])
      expect(profileComposable.profile.role).toBe('NormalUser')
    })

    it('handles network error during avatar upload gracefully', async () => {
      const file = new File(['dummy'], 'avatar.png', { type: 'image/png' })
      vi.spyOn(ProfileService, 'uploadAvatar').mockRejectedValueOnce(new Error('Network error'))
      const result = await profileComposable.handleAvatarUpload(file)
      expect(result.valid).toBe(true)
    })

    it('calls ProfileService.updateProfile when userId and rawUserData exist', async () => {
      const updateSpy = vi.spyOn(ProfileService, 'updateProfile').mockResolvedValueOnce()
      profileComposable.profile.id = '123'
      profileComposable.profile.rawUserData = {
        id: '123',
        name: 'Jane Doe',
        employeeId: 'EMP001',
        email: 'jane@example.com',
        team: 'DotNet',
        teamId: '5',
        dob: '1995-05-15',
        avatarUrl: null,
        roles: [{ roleId: '7', roleName: 'AdminHR' }],
        isActive: true,
      }

      await profileComposable.updateProfile({
        name: 'Jane Doe Updated',
        phone: '+91 99999 11111',
        dob: new Date(1995, 4, 15),
        joinedDate: null,
      })

      expect(updateSpy).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          name: 'Jane Doe Updated',
        }),
      )
    })

    it('handles ProfileService.updateProfile backend error gracefully', async () => {
      vi.spyOn(ProfileService, 'updateProfile').mockRejectedValueOnce(new Error('Update failed'))
      profileComposable.profile.id = '123'
      profileComposable.profile.rawUserData = {
        id: '123',
        name: 'Jane Doe',
        employeeId: 'EMP001',
        email: 'jane@example.com',
        team: 'DotNet',
        teamId: '5',
        dob: '1995-05-15',
        avatarUrl: null,
        roles: [],
        isActive: true,
      }

      await expect(
        profileComposable.updateProfile({
          name: 'Jane Doe',
          phone: '+91 99999 11111',
          dob: null,
          joinedDate: null,
        }),
      ).rejects.toThrow('Update failed')
    })

    it('handles changePassword error when backend fails with message', async () => {
      vi.spyOn(ProfileService, 'changePassword').mockRejectedValueOnce({
        response: { data: { message: 'Incorrect current password' } },
      })
      const result = await profileComposable.changePassword('oldpass1', 'newpass123', 'newpass123')
      expect(result.success).toBe(false)
      expect(result.message).toBe('Incorrect current password')
    })
  })

  describe('filterDisplayRoles utility', () => {
    it('keeps NormalUser or Normal User when other roles exist, listed last', () => {
      expect(filterDisplayRoles(['NormalUser', 'AdminHR', 'President'])).toEqual([
        'AdminHR',
        'President',
        'NormalUser',
      ])
      expect(filterDisplayRoles(['Normal User', 'Director'])).toEqual(['Director', 'Normal User'])
    })

    it('keeps NormalUser when it is the only role', () => {
      expect(filterDisplayRoles(['NormalUser'])).toEqual(['NormalUser'])
      expect(filterDisplayRoles(['Normal User'])).toEqual(['Normal User'])
    })

    it('drops duplicates and blanks', () => {
      expect(filterDisplayRoles(['Admin', 'admin', '', 'Manager'])).toEqual(['Admin', 'Manager'])
    })

    it('handles empty roles array safely', () => {
      expect(filterDisplayRoles([])).toEqual([])
    })
  })
  describe('switching users', () => {
    // JWTs whose payload `sub` is the user id
    const tokenFor = (sub: string) => `h.${btoa(JSON.stringify({ sub }))}.s`
    const userDto = (id: string, name: string, roleName: string, avatarUrl: string | null) => ({
      id,
      name,
      employeeId: `EMP-${id}`,
      email: `${name.toLowerCase().replace(/\s+/g, '.')}@shraddha.com`,
      team: 'DotNet',
      teamId: '5',
      dob: '1995-05-15',
      avatarUrl,
      roles: [{ roleId: roleName, roleName }],
      isActive: true,
    })

    it('clears the previous user when they log out', async () => {
      const authStore = useAuthStore()
      authStore.setTokens(tokenFor('user-a'), 'refresh')
      vi.mocked(ProfileService.getProfile).mockResolvedValueOnce(
        userDto('user-a', 'Asha Menon', 'President', '/uploads/a.png'),
      )
      await profileComposable.fetchProfile(true)
      expect(profileComposable.profile.roles).toEqual(['President'])

      authStore.clearTokens()
      await nextTick()

      expect(profileComposable.profile.name).toBe('')
      expect(profileComposable.profile.roles).toEqual([])
      expect(profileComposable.profile.avatarUrl).toBeNull()
      expect(profileComposable.profile.rawUserData).toBeNull()
    })

    it("loads the new user's profile instead of reusing the cached one", async () => {
      const authStore = useAuthStore()
      authStore.setTokens(tokenFor('user-a'), 'refresh')
      vi.mocked(ProfileService.getProfile).mockResolvedValueOnce(
        userDto('user-a', 'Asha Menon', 'President', '/uploads/a.png'),
      )
      await profileComposable.fetchProfile()

      authStore.setTokens(tokenFor('user-b'), 'refresh')
      vi.mocked(ProfileService.getProfile).mockResolvedValueOnce(
        userDto('user-b', 'Ravi Kumar', 'Treasurer', null),
      )
      await profileComposable.fetchProfile()

      expect(ProfileService.getProfile).toHaveBeenLastCalledWith('user-b')
      expect(profileComposable.profile.name).toBe('Ravi Kumar')
      expect(profileComposable.profile.roles).toEqual(['Treasurer'])
      // User B has no avatar, so User A's must not carry over
      expect(profileComposable.profile.avatarUrl).toBeNull()
    })

    it('ignores a profile response that arrives after the user logged out', async () => {
      const authStore = useAuthStore()
      authStore.setTokens(tokenFor('user-a'), 'refresh')
      let resolveProfile: (value: ReturnType<typeof userDto>) => void = () => {}
      vi.mocked(ProfileService.getProfile).mockReturnValueOnce(
        new Promise((resolve) => {
          resolveProfile = resolve
        }) as never,
      )
      const pending = profileComposable.fetchProfile(true)

      authStore.clearTokens()
      resolveProfile(userDto('user-a', 'Asha Menon', 'President', null))
      await pending

      expect(profileComposable.profile.name).toBe('')
      expect(profileComposable.profile.roles).toEqual([])
    })

    it('refetches when forced while an older fetch is still in flight', async () => {
      const authStore = useAuthStore()
      authStore.setTokens(tokenFor('user-a'), 'refresh')
      let resolveStale: (value: ReturnType<typeof userDto>) => void = () => {}
      vi.mocked(ProfileService.getProfile)
        .mockReturnValueOnce(
          new Promise((resolve) => {
            resolveStale = resolve
          }) as never,
        )
        .mockResolvedValueOnce(userDto('user-a', 'Asha Menon', 'Treasurer', null))

      const stale = profileComposable.fetchProfile()
      const forced = profileComposable.fetchProfile(true)
      resolveStale(userDto('user-a', 'Asha Menon', 'President', null))
      await Promise.all([stale, forced])

      expect(ProfileService.getProfile).toHaveBeenCalledTimes(2)
      expect(profileComposable.profile.roles).toEqual(['Treasurer'])
    })

    it('fetches after a page reload even though the stored profile has the same user id', async () => {
      const authStore = useAuthStore()
      authStore.setTokens(tokenFor('user-a'), 'refresh')
      // A reload rebuilds the placeholder profile from browser storage, including the user id
      authStore.setUser({ id: 'user-a', name: 'Asha Menon' })
      resetSharedProfile()
      expect(profileComposable.profile.id).toBe('user-a')
      vi.mocked(ProfileService.getProfile).mockResolvedValue(
        userDto('user-a', 'Asha Menon', 'Treasurer', null),
      )

      await profileComposable.fetchProfile()
      await profileComposable.fetchProfile()

      expect(ProfileService.getProfile).toHaveBeenCalledTimes(1)
      expect(profileComposable.profile.roles).toEqual(['Treasurer'])
    })
  })
})
