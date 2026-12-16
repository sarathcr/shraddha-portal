import type { ApiResponse } from '@/shared/types'
import type { BulkDeleteUsersResponse, User } from '@/modules/roles/types/user.types'
import type {
  UserCsvUploadApiResponse,
  UserCsvValidationErrorResponse,
} from '@/modules/roles/types/userCsvUpload.types'

export const mockUserManagementUsers: User[] = [
  {
    id: 'user-1001',
    name: 'Nisha Rao',
    employeeId: 'IN284',
    dob: '1991-06-14',
    email: 'nisha.rao@example.com',
    team: 'Operations',
    teamId: 'team-1',
    roles: [{ role: 'Normal User', roleId: 'role-normal' }],
    isActive: true,
  },
  {
    id: 'user-1002',
    name: 'Aarav Mehta',
    employeeId: 'TR102',
    dob: '1988-09-03',
    email: 'aarav.mehta@example.com',
    designation: 'Finance Manager',
    team: 'Finance',
    teamId: 'team-2',
    roles: [{ role: 'Manager', roleId: 'role-manager' }],
    isActive: true,
  },
  {
    id: 'user-1003',
    name: 'Sana Iyer',
    employeeId: 'IN390',
    dob: '1995-02-21',
    email: 'sana.iyer@example.com',
    team: 'Operations',
    teamId: 'team-1',
    roles: [],
    isActive: false,
  },
]

export const mockUserManagementResponse: ApiResponse<User[]> = {
  succeeded: true,
  data: mockUserManagementUsers,
  pageNumber: 1,
  pageSize: 10,
  totalRecords: mockUserManagementUsers.length,
  totalPages: 1,
}

export const mockUserCsvUploadSuccess: UserCsvUploadApiResponse = {
  statusCode: 200,
  message: '1 user imported successfully.',
  data: {
    totalProcessed: 1,
    successCount: 1,
    failureCount: 0,
    importedUsers: [
      {
        id: 'user-csv-1001',
        name: 'Nisha Rao',
        employeeId: 'IN284',
        email: 'nisha.rao@example.com',
        team: 'Operations',
        teamId: 'team-1',
        roles: [{ role: 'Normal User', roleId: 'role-normal' }],
        dob: '1991-06-14',
        isActive: true,
        userSource: 'CSV',
      },
    ],
  },
}

export const mockUserCsvUploadValidationError: UserCsvValidationErrorResponse = {
  statusCode: 422,
  message: 'CSV validation failed. No records were imported.',
  errors: [
    {
      row: 2,
      column: 'Email',
      value: 'invalid-email',
      reason: 'Email format is invalid.',
    },
  ],
}

export const mockBulkDeleteUsersResponse: ApiResponse<BulkDeleteUsersResponse> = {
  succeeded: true,
  message: '3 users deleted successfully.',
  data: {
    deletedCount: 3,
    deletedUserIds: ['user-1001', 'user-1002', 'user-1003'],
  },
}

export const mockBulkDeleteUsersValidationError = {
  succeeded: false,
  message: 'Deletion failed: at least one active Admin HR must remain in the system.',
  errorValue: 'Deletion failed: at least one active Admin HR must remain in the system.',
}
