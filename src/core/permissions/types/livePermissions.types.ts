/** `GET /api/authorization/auth/permissions` 200 body (contract from change 487051). */
export interface LivePermissionsDto {
  userId: number
  roles: string[]
  permissions: { module: string; actions: string[] }[]
  permissionVersion: number
  accessToken: string
}

/** `403` body every service returns when the JWT's PermissionVersion is stale (487051). */
export interface PermissionsChangedErrorDto {
  statusCode: 403
  errorCode: 'PERMISSIONS_CHANGED'
  businessError: 4031
  message: string
}
