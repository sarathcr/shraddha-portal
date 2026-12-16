import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/constants'
import { uploadUsersCsv } from './userImportService'

vi.mock('@/shared/constants', () => ({ api: { post: vi.fn() } }))

describe('userImportService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uploads the selected file once as multipart form field file', async () => {
    const file = new File(
      [
        'Name,Email,EmployeeId,DateOfBirth,Team,Role,Status\nNisha Rao,nisha@example.com,IN284,14/06/1991,Operations,Normal User,Active',
      ],
      'users.csv',
      { type: 'text/csv' },
    )
    const wireResponse = {
      statusCode: 200 as const,
      message: '1 user imported successfully.',
      data: { totalProcessed: 1, successCount: 1, failureCount: 0, importedUsers: [] },
    }
    vi.mocked(api.post).mockResolvedValueOnce({ data: wireResponse } as never)

    await expect(uploadUsersCsv(file)).resolves.toEqual({
      successCount: 1,
      failureCount: 0,
      message: '1 user imported successfully.',
      importedUsers: [],
      totalProcessed: 1,
    })

    expect(api.post).toHaveBeenCalledTimes(1)
    const [path, formData, config] = vi.mocked(api.post).mock.calls[0] as [
      string,
      FormData,
      { headers: { 'Content-Type': string } },
    ]
    expect(path).toBe('/users/upload-csv')
    expect(formData).toBeInstanceOf(FormData)
    expect(formData.get('file')).toMatchObject({ name: 'users.csv', type: 'text/csv' })
    expect([...formData.keys()]).toEqual(['file'])
    expect(config.headers['Content-Type']).toBe('multipart/form-data')
  })
})
