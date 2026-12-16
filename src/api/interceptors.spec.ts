import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import { setupInterceptors } from './interceptors'

vi.mock('@/core/auth/authStore', () => ({
  useAuthStore: () => ({ accessToken: null, refreshToken: null }),
}))
vi.mock('@/core/permissions/permissionStore', () => ({
  usePermissionStore: () => ({ clearPermissions: vi.fn() }),
}))
vi.mock('@/core/router', () => ({ default: { push: vi.fn() } }))

const makeUploadForm = (csv: string): FormData => {
  const form = new FormData()
  form.append('file', new File([csv], 'users.csv', { type: 'text/csv' }))
  return form
}

describe('mock upload interceptor', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_MOCK_API', 'true')
  })

  afterEach(() => vi.unstubAllEnvs())

  const createMockApi = () => {
    const instance = axios.create()
    setupInterceptors(instance)
    return instance
  }

  it('returns the contract-shaped success response for a multipart CSV request', async () => {
    const api = createMockApi()
    const response = await api.post(
      '/authorization/users/upload-csv',
      makeUploadForm(
        [
          'Name,Email,EmployeeId,DateOfBirth,Team,Role,Status',
          'New User,new.user@example.com,TR900,14/06/1991,Operations,Normal User,Active',
        ].join('\n'),
      ),
    )

    expect(response.data).toMatchObject({
      statusCode: 200,
      data: {
        successCount: 1,
        failureCount: 0,
        importedUsers: [expect.objectContaining({ userSource: 'CSV' })],
      },
    })
  })

  it('rejects mock validation errors with HTTP 422 and the structured error DTO', async () => {
    const api = createMockApi()
    await expect(
      api.post(
        '/authorization/users/upload-csv',
        makeUploadForm(
          [
            'Name,Email,EmployeeId,DateOfBirth,Team,Role,Status',
            'Duplicate,nisha.rao@example.com,TR901,14/06/1991,Operations,Normal User,Active',
          ].join('\n'),
        ),
      ),
    ).rejects.toMatchObject({
      response: {
        status: 422,
        data: {
          errors: [
            {
              row: 2,
              column: 'Email',
              value: 'nisha.rao@example.com',
              reason: 'Email already exists in the database.',
            },
          ],
        },
      },
    })
  })
})
