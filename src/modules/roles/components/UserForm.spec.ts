import { describe, expect, it } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { AppToggleSwitch } from '@/shared/components'
import type { User } from '@/modules/roles/types/user.types'
import UserForm from './UserForm.vue'

const baseUser: Omit<User, 'id'> = {
  name: 'Nisha Rao',
  employeeId: 'EMP-1',
  email: 'nisha@example.com',
  designation: 'Analyst',
  dob: '1990-01-01',
  team: 'team-1',
  isActive: true,
  roles: [],
}

const mountForm = (initialData?: Omit<User, 'id'>) =>
  shallowMount(UserForm, {
    props: { teams: [], roles: [], isLoading: false, initialData },
    global: { renderStubDefaultSlot: true },
  })

const statusValue = (wrapper: ReturnType<typeof mountForm>) =>
  wrapper.findComponent(AppToggleSwitch).props('modelValue')

describe('UserForm status', () => {
  it('shows an inactive user as inactive when editing', () => {
    expect(statusValue(mountForm({ ...baseUser, isActive: false }))).toBe(false)
  })

  it('shows an active user as active when editing', () => {
    expect(statusValue(mountForm(baseUser))).toBe(true)
  })

  it('prefers isActive over a stale status value', () => {
    expect(statusValue(mountForm({ ...baseUser, isActive: false, status: true }))).toBe(false)
  })

  it('defaults to active when creating a user', () => {
    expect(statusValue(mountForm())).toBe(true)
  })
})
