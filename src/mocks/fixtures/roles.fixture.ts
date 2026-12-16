import type { ApiResponse } from '@/shared/types'

/** Role ID whose `PUT /authorization/Roles/{id}` fails in mock mode. */
export const MOCK_ROLE_UPDATE_ERROR_ID = 'role-update-error'

export const mockRoleUpdateErrorResponse: {
  status: number
  data: ApiResponse<null> & { errorValue: string }
} = {
  status: 400,
  data: {
    succeeded: false,
    message: 'Validation failed',
    errorValue: 'Role permissions could not be updated.',
    data: null,
  },
}
