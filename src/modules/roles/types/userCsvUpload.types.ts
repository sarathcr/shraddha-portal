export interface UserCsvImportedUser {
  id: string
  name: string
  employeeId: string
  email: string
  team: string
  teamId?: string
  dob?: string | null
  isActive: boolean
  userSource: 'CSV'
  roles: Array<{ role: string; roleId: string }>
}

export interface UserCsvUploadData {
  totalProcessed: number
  successCount: number
  failureCount: number
  importedUsers: UserCsvImportedUser[]
}

/** Wire response defined by change 485474. */
export interface UserCsvUploadApiResponse {
  statusCode: 200
  message: string
  data: UserCsvUploadData
}

/** Normalized result consumed by the import dialog. */
export interface UserCsvUploadResponse {
  totalProcessed: number
  successCount: number
  failureCount: number
  message: string
  importedUsers: UserCsvImportedUser[]
}

export interface UserCsvRowValidationError {
  row: number
  column: string
  value: string
  reason: string
}

export interface UserCsvValidationErrorResponse {
  statusCode: 422
  message: string
  errors: UserCsvRowValidationError[]
}
