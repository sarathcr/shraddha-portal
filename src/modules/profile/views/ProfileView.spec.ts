import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { useAuthStore } from '@/core/auth/authStore'
import ChangePasswordDialog from '../components/ChangePasswordDialog.vue'
import EditProfileDialog from '../components/EditProfileDialog.vue'
import ProfileSummaryCard from '../components/ProfileSummaryCard.vue'
import { resetSharedProfile, useProfile } from '../composables/useProfile'
import { ProfileService, type UserResponseDto } from '../services/profileService'
import ProfileView from './ProfileView.vue'

const toastAdd = vi.fn()
vi.mock('@/shared/composables/useAppToast', () => ({ useAppToast: () => ({ add: toastAdd }) }))
vi.mock('../services/profileService', () => ({
  ProfileService: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    uploadAvatar: vi.fn(),
    changePassword: vi.fn(),
  },
  resolveAvatarUrl: vi.fn((url: string | null) => url),
}))

const service = vi.mocked(ProfileService)
const user: UserResponseDto = {
  id: '1',
  name: 'Asha Menon',
  employeeId: 'EMP001',
  email: 'asha@shraddha.com',
  team: 'DotNet',
  teamId: '5',
  dob: '1995-05-15',
  joinedDate: '15-06-2020',
  phoneNumber: '+91 90000 11111',
  avatarUrl: null,
  roles: [{ roleId: '7', roleName: 'AdminHR' }],
  isActive: true,
}

// happy-dom/jsdom lack matchMedia, which PrimeVue's date picker calls on mount
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList

let wrapper: VueWrapper
const mountView = () => {
  wrapper = mount(ProfileView, {
    global: { plugins: [PrimeVue], stubs: { AppToast: true, teleport: true } },
  })
  return wrapper
}
const mountReady = async () => {
  service.getProfile.mockResolvedValue(user)
  mountView()
  await flushPromises()
}
const button = (text: string) => wrapper.findAll('button').find((b) => b.text() === text)
const lastToast = () => toastAdd.mock.lastCall?.[0]

beforeEach(() => {
  setActivePinia(createPinia())
  resetSharedProfile()
  vi.resetAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  useAuthStore().setTokens(`h.${btoa(JSON.stringify({ sub: '1' }))}.s`, 'refresh')
  global.URL.createObjectURL = vi.fn(() => 'blob:preview')
  global.URL.revokeObjectURL = vi.fn()
})
afterEach(() => wrapper.unmount())

describe('ProfileView states', () => {
  it('shows a skeleton, no profile values and no Edit action while loading', async () => {
    service.getProfile.mockReturnValue(new Promise(() => {}))
    mountView()
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('My Profile')
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('+91')
    expect(wrapper.text()).not.toContain('Joined')
    expect(button('Edit Profile')).toBeUndefined()
  })

  it('joins a load started by the header without a second request', async () => {
    let resolve!: (value: UserResponseDto) => void
    service.getProfile.mockReturnValue(new Promise((r) => (resolve = r)))
    void useProfile().fetchProfile()
    mountView()
    await flushPromises()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)

    resolve(user)
    await flushPromises()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(service.getProfile).toHaveBeenCalledTimes(1)
  })

  it('shows the sections once loaded', async () => {
    await mountReady()
    for (const text of ['Asha Menon', 'Personal Information', 'Security & Credentials']) {
      expect(wrapper.text()).toContain(text)
    }
    expect(wrapper.text()).toContain('+91 90000 11111')
    expect(wrapper.text()).toContain('Joined 2020')
    expect(wrapper.text()).toContain('Jun 15, 2020')
    expect(button('Edit Profile')).toBeDefined()
  })

  it('keeps loaded data on revisit and when a refresh fails', async () => {
    await mountReady()
    wrapper.unmount()
    mountView()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(service.getProfile).toHaveBeenCalledTimes(1)

    service.getProfile.mockRejectedValue(new Error('down'))
    await useProfile().fetchProfile(true)
    await flushPromises()
    expect(wrapper.text()).toContain('Asha Menon')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('shows an error with Retry, then the skeleton and the profile', async () => {
    service.getProfile.mockRejectedValueOnce(new Error('down'))
    mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Unable to load your profile')
    expect(wrapper.text()).not.toContain('Personal Information')
    expect(button('Edit Profile')).toBeUndefined()

    let resolve!: (value: UserResponseDto) => void
    service.getProfile.mockReturnValue(new Promise((r) => (resolve = r)))
    await button('Retry')!.trigger('click')
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    resolve(user)
    await flushPromises()
    expect(wrapper.text()).toContain('Asha Menon')
  })
})

describe('ProfileView actions', () => {
  it('opens each dialog from its action', async () => {
    await mountReady()
    await button('Edit Profile')!.trigger('click')
    expect(wrapper.getComponent(EditProfileDialog).props('visible')).toBe(true)
    await button('Update')!.trigger('click')
    expect(wrapper.getComponent(ChangePasswordDialog).props('visible')).toBe(true)
  })

  const edit = async () => {
    const data = { name: 'Asha M', phone: '', dob: null, joinedDate: new Date(2021, 0, 2) }
    wrapper.getComponent(EditProfileDialog).vm.$emit('submit', data)
    await flushPromises()
  }

  it('pre-fills the edit dialog with the saved values', async () => {
    await mountReady()
    expect(wrapper.getComponent(EditProfileDialog).props('initialData')).toEqual({
      name: 'Asha Menon',
      phone: '+91 90000 11111',
      dob: new Date(1995, 4, 15),
      joinedDate: new Date(2020, 5, 15),
    })
  })

  it('leaves out fields the response has no value for', async () => {
    service.getProfile.mockResolvedValue({ ...user, phoneNumber: null, joinedDate: null })
    mountView()
    await flushPromises()
    const labels = wrapper.findAll('dt').map((n) => n.text())
    expect(labels).not.toContain('Phone Number')
    expect(labels).not.toContain('Joining Date')
    expect(wrapper.text()).not.toContain('Joined')
  })

  it('saves the profile and reports success', async () => {
    await mountReady()
    await edit()
    expect(service.updateProfile).toHaveBeenCalledWith('1', expect.anything())
    expect(wrapper.get('h2').text()).toBe('Asha M')
    expect(wrapper.text()).toContain('Jan 02, 2021')
    expect(lastToast()).toMatchObject({ severity: 'success', summary: 'Profile Updated' })
  })

  it.each([
    [{ response: { data: { message: 'Name taken' } } }, 'Name taken'],
    [{ response: { data: { errorValue: 'Bad value' } } }, 'Bad value'],
    [{}, 'Unable to update your profile. Please try again.'],
  ])('reports a failed save and keeps the profile (%j)', async (error, detail) => {
    await mountReady()
    service.updateProfile.mockRejectedValue(error)
    await edit()
    expect(wrapper.get('h2').text()).toBe('Asha Menon')
    expect(lastToast()).toMatchObject({ summary: 'Profile Update Failed', detail })
  })

  const upload = async (type: string) => {
    const file = new File(['x'], 'a', { type })
    wrapper.getComponent(ProfileSummaryCard).vm.$emit('avatar-select', file)
    await flushPromises()
  }

  it('reports the result of a picture upload', async () => {
    await mountReady()
    await upload('text/plain')
    expect(lastToast()).toMatchObject({
      summary: 'Upload Error',
      detail: 'Only PNG, JPG, or JPEG images are supported.',
    })
    expect(service.uploadAvatar).not.toHaveBeenCalled()

    await upload('image/png')
    expect(lastToast()).toMatchObject({ severity: 'success', summary: 'Avatar Updated' })
  })

  const changePassword = async () => {
    await button('Update')!.trigger('click')
    const payload = { currentPass: 'current', newPass: 'newpass1', confirmPass: 'newpass1' }
    wrapper.getComponent(ChangePasswordDialog).vm.$emit('submit', payload)
    await flushPromises()
  }

  it('closes the password dialog on success', async () => {
    await mountReady()
    await changePassword()
    expect(wrapper.getComponent(ChangePasswordDialog).props('visible')).toBe(false)
    expect(lastToast()).toMatchObject({ detail: 'Password updated successfully.' })
  })

  it.each([
    [{ response: { data: { message: 'Wrong password' } } }, 'Wrong password'],
    [{}, 'Failed to update password.'],
  ])('keeps the password dialog open when the API rejects (%j)', async (error, detail) => {
    await mountReady()
    service.changePassword.mockRejectedValue(error)
    await changePassword()
    expect(wrapper.getComponent(ChangePasswordDialog).props('visible')).toBe(true)
    expect(lastToast()).toMatchObject({ summary: 'Password Error', detail })
  })
})
