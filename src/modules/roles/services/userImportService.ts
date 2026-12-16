import { api } from '@/shared/constants'
import type { UserCsvUploadApiResponse, UserCsvUploadResponse } from '../types/userCsvUpload.types'

export const uploadUsersCsv = async (file: File): Promise<UserCsvUploadResponse> => {
  const formData = new FormData()
  formData.append('file', file, file.name)

  const response = await api.post<UserCsvUploadApiResponse>('/users/upload-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return {
    ...response.data.data,
    message: response.data.message,
  }
}
