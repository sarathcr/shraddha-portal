import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import PersonalInfoCard from './PersonalInfoCard.vue'
import ProfileAvatar from './ProfileAvatar.vue'
import ProfileSkeleton from './ProfileSkeleton.vue'
import ProfileSummaryCard from './ProfileSummaryCard.vue'
import SecurityCard from './SecurityCard.vue'
import type { UserProfile } from '../composables/useProfile'

const global = { plugins: [PrimeVue] }

const profile = (extra: Partial<UserProfile> = {}, isActive = true): UserProfile => ({
  id: '1',
  name: 'Asha Menon',
  email: 'asha@shraddha.com',
  role: 'AdminHR, President',
  roles: ['AdminHR', 'President'],
  phone: '+91 90000 11111',
  dob: '1995-05-15',
  joinedDate: '2024-03-10',
  avatarUrl: null,
  rawUserData: { isActive } as UserProfile['rawUserData'],
  ...extra,
})

const mountSummary = (value: UserProfile, roles = value.roles ?? []) =>
  mount(ProfileSummaryCard, { props: { profile: value, roles }, global })

describe('ProfileSummaryCard', () => {
  it('shows name, email, role badges, status and joining year', () => {
    const wrapper = mountSummary(profile())
    expect(wrapper.get('h2').text()).toBe('Asha Menon')
    expect(wrapper.text()).toContain('asha@shraddha.com')
    expect(
      wrapper
        .findAll('[data-testid="profile-roles"] [data-testid="app-badge"]')
        .map((b) => b.text()),
    ).toEqual(['AdminHR', 'President'])
    expect(wrapper.get('[data-testid="profile-status"]').text()).toBe('Active Account')
    expect(wrapper.get('[data-testid="profile-joined"]').text()).toBe('Joined 2024')
  })

  it('takes the joining year from the response format', () => {
    const wrapper = mountSummary(profile({ joinedDate: '15-06-2020' }))
    expect(wrapper.get('[data-testid="profile-joined"]').text()).toBe('Joined 2020')
  })

  it('omits the joining label for an unusable date', () => {
    const wrapper = mountSummary(profile({ joinedDate: '31-02-2020' }))
    expect(wrapper.find('[data-testid="profile-joined"]').exists()).toBe(false)
  })

  it('shows an inactive account', () => {
    const status = mountSummary(profile({}, false)).get('[data-testid="profile-status"]')
    expect(status.text()).toBe('Inactive Account')
    expect(status.attributes('data-tone')).toBe('neutral')
  })

  it('omits the joining year and roles when there are none', () => {
    const wrapper = mountSummary(profile({ joinedDate: null }), [])
    expect(wrapper.find('[data-testid="profile-joined"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="profile-roles"]').exists()).toBe(false)
  })

  it('passes on a selected picture', () => {
    const wrapper = mountSummary(profile())
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    wrapper.getComponent(ProfileAvatar).vm.$emit('select', file)
    expect(wrapper.emitted('avatar-select')).toEqual([[file]])
  })
})

describe('ProfileAvatar', () => {
  const mountAvatar = (avatarUrl: string | null) =>
    mount(ProfileAvatar, { props: { name: 'Asha Menon', avatarUrl } })

  it('shows the picture, falling back to initials until the URL changes', async () => {
    const wrapper = mountAvatar('https://example.test/a.png')
    await wrapper.get('img').trigger('error')
    expect(wrapper.get('[data-testid="profile-initials"]').text()).toBe('AS')

    await wrapper.setProps({ avatarUrl: 'https://example.test/b.png' })
    expect(wrapper.get('img').attributes('src')).toBe('https://example.test/b.png')
  })

  it('shows initials without a picture', () => {
    expect(mountAvatar(null).get('[data-testid="profile-initials"]').text()).toBe('AS')
  })

  it('has a named upload button that is visible on keyboard focus and opens the picker', async () => {
    const wrapper = mountAvatar(null)
    const button = wrapper.get('button[aria-label="Upload profile picture"]')
    expect(button.classes()).toContain('focus-visible:opacity-100')
    let opened = false
    wrapper.get('input[type="file"]').element.addEventListener('click', () => (opened = true))
    await button.trigger('click')
    expect(opened).toBe(true)
  })

  it('emits the chosen file and resets the input; ignores an empty choice', async () => {
    const wrapper = mountAvatar(null)
    const input = wrapper.get('input[type="file"]')
    await input.trigger('change')
    expect(wrapper.emitted('select')).toBeUndefined()

    const file = new File(['x'], 'a.png', { type: 'image/png' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(wrapper.emitted('select')).toEqual([[file]])
    expect((input.element as HTMLInputElement).value).toBe('')
  })
})

describe('PersonalInfoCard', () => {
  const values = (value: UserProfile) => {
    const wrapper = mount(PersonalInfoCard, { props: { profile: value }, global })
    const labels = wrapper.findAll('dt').map((n) => n.text())
    return Object.fromEntries(wrapper.findAll('dd').map((n, i) => [labels[i], n.text()]))
  }

  it('lists every field', () => {
    expect(values(profile())).toEqual({
      'Full Name': 'Asha Menon',
      'Email Address': 'asha@shraddha.com',
      'Designation / Role': 'AdminHR, President',
      'Phone Number': '+91 90000 11111',
      'Date of Birth': 'May 15, 1995',
      'Joining Date': 'Mar 10, 2024',
    })
  })

  it('reads dates in the response format and shows the calendar icon', () => {
    const value = profile({ dob: '15-06-1995', joinedDate: '05-06-2020' })
    expect(values(value)).toMatchObject({
      'Date of Birth': 'Jun 15, 1995',
      'Joining Date': 'Jun 05, 2020',
    })
    const wrapper = mount(PersonalInfoCard, { props: { profile: value }, global })
    expect(wrapper.findAll('i.pi-calendar')).toHaveLength(2)
  })

  it('leaves out fields that have no value', () => {
    const empty = profile({ role: '', phone: '', dob: null, joinedDate: null })
    expect(values(empty)).toEqual({
      'Full Name': 'Asha Menon',
      'Email Address': 'asha@shraddha.com',
    })
  })

  it('leaves out an unusable date', () => {
    expect(values(profile({ joinedDate: '31-02-2020' }))).not.toHaveProperty('Joining Date')
  })
})

describe('SecurityCard', () => {
  it('offers a named password update action', async () => {
    const wrapper = mount(SecurityCard, { global })
    expect(wrapper.text()).toContain('Security & Credentials')
    const button = wrapper.get('button[aria-label="Update password"]')
    expect(button.text()).toBe('Update')
    await button.trigger('click')
    expect(wrapper.emitted('update-password')).toHaveLength(1)
  })
})

describe('ProfileSkeleton', () => {
  it('is announced as busy', () => {
    const status = mount(ProfileSkeleton, { global }).get('[role="status"]')
    expect(status.attributes('aria-busy')).toBe('true')
    expect(status.attributes('aria-label')).toBe('Loading profile')
  })
})
