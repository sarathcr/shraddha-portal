const PERMISSION_LABELS: Record<string, string> = {
  READ: 'Read',
  CREATE: 'Create',
  UPDATE: 'Update',
  DELETE: 'Delete',
  MANAGE: 'Manage',
  APPROVEREJECT: 'Approve / Reject',
}

/** Turns an API module key such as "RolesAndAccess" into "Roles And Access". */
export const formatModuleName = (moduleName: string): string =>
  moduleName
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()

/** Turns an API permission key such as "APPROVEREJECT" into "Approve / Reject". */
export const formatPermissionLabel = (permission: string): string => {
  const key = permission.replace(/[\s_-]+/g, '').toUpperCase()
  if (PERMISSION_LABELS[key]) return PERMISSION_LABELS[key]
  const words = permission.replace(/[_-]+/g, ' ').trim().toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
