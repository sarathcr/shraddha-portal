import { describe, it, expect } from 'vitest'
import { mockProfileData, mockProfileUpdateRequest } from '@/mocks/fixtures/profile.fixture'
import { buildProfileUpdate, type ProfileEdits } from './profileUpdate'

const edits = (extra: Partial<ProfileEdits> = {}): ProfileEdits => ({
  name: mockProfileData.name,
  phone: mockProfileData.phoneNumber!,
  dob: new Date(1995, 5, 15),
  joinedDate: new Date(2020, 5, 15),
  ...extra,
})

describe('buildProfileUpdate', () => {
  it('matches the contract request, re-sending unchanged dates as YYYY-MM-DD', () => {
    expect(buildProfileUpdate(mockProfileData, edits())).toEqual(mockProfileUpdateRequest)
  })

  it('changes only the name when only the name was edited', () => {
    expect(buildProfileUpdate(mockProfileData, edits({ name: '  Asha  ' }))).toEqual({
      ...mockProfileUpdateRequest,
      name: 'Asha',
    })
  })

  it('sends picked dates as YYYY-MM-DD', () => {
    const picked = edits({ dob: new Date(1990, 0, 5), joinedDate: new Date(2021, 11, 31) })
    expect(buildProfileUpdate(mockProfileData, picked)).toMatchObject({
      dob: '1990-01-05',
      joinedDate: '2021-12-31',
    })
  })

  it('sends an emptied joining date as an empty string', () => {
    expect(buildProfileUpdate(mockProfileData, edits({ joinedDate: null })).joinedDate).toBe('')
  })

  it.each([null, undefined, ''])('sends a never-set joining date (%j) as empty', (empty) => {
    const user = { ...mockProfileData, joinedDate: empty }
    expect(buildProfileUpdate(user, edits({ joinedDate: null })).joinedDate).toBe('')
  })

  it('sends an unreadable saved joining date back unless replaced', () => {
    const user = { ...mockProfileData, joinedDate: '31-02-2020' }
    expect(buildProfileUpdate(user, edits({ joinedDate: null })).joinedDate).toBe('31-02-2020')
    const replaced = edits({ joinedDate: new Date(2020, 1, 28) })
    expect(buildProfileUpdate(user, replaced).joinedDate).toBe('2020-02-28')
  })

  it('assigns no default role or team', () => {
    const payload = buildProfileUpdate({ ...mockProfileData, roles: [], teamId: '' }, edits())
    expect(payload.roles).toEqual([])
    expect(payload.teamId).toBeUndefined()
  })

  it('leaves absent attributes out', () => {
    const user = { ...mockProfileData, designation: null, roles: undefined as never }
    const sent = JSON.parse(JSON.stringify(buildProfileUpdate(user, edits())))
    expect(sent).not.toHaveProperty('designation')
    expect(sent).not.toHaveProperty('roles')
  })

  it('sends an empty phone number when the user removed it', () => {
    expect(buildProfileUpdate(mockProfileData, edits({ phone: '  ' })).phoneNumber).toBe('')
  })

  it('keeps an inactive status', () => {
    expect(buildProfileUpdate({ ...mockProfileData, isActive: false }, edits()).isActive).toBe(
      false,
    )
  })
})
