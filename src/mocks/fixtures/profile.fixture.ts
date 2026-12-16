import type {
  UpdateProfilePayload,
  UserResponseDto,
} from '@/modules/profile/services/profileService'

/**
 * Mock Profile Fixtures
 * Derived from Redmine Tasks #485023 (Profile Enhancement) and #487032 (Joining Date)
 */
export const mockProfileData: UserResponseDto = {
  id: '1',
  name: 'System Administrator',
  employeeId: 'EMP001',
  email: 'admin@shraddha.com',
  team: 'DotNet',
  teamId: '5',
  designation: 'Senior Engineer',
  dob: '1995-06-15',
  joinedDate: '15-06-2020',
  phoneNumber: '+91 90000 00000',
  isActive: true,
  roles: [{ roleId: '7', roleName: 'AdminHR' }],
  avatarUrl: null,
}

export const mockProfileUpdateRequest: UpdateProfilePayload = {
  name: 'System Administrator',
  dob: '1995-06-15',
  joinedDate: '2020-06-15',
  phoneNumber: '+91 90000 00000',
  employeeId: 'EMP001',
  email: 'admin@shraddha.com',
  designation: 'Senior Engineer',
  teamId: 5,
  roles: ['7'],
  isActive: true,
}

export const mockProfileUpdateSuccess = { message: 'User updated successfully.' }
