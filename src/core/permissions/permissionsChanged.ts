export const PERMISSIONS_CHANGED_ERROR_CODE = 'PERMISSIONS_CHANGED'
export const PERMISSIONS_CHANGED_BUSINESS_ERROR = 4031

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const carriesSignal = (body: Record<string, unknown>): boolean =>
  body.errorCode === PERMISSIONS_CHANGED_ERROR_CODE ||
  Number(body.businessError) === PERMISSIONS_CHANGED_BUSINESS_ERROR

/**
 * True for a `403` whose body says the session's permissions changed after its JWT was issued
 * (`errorCode: "PERMISSIONS_CHANGED"` or `businessError: 4031`), also when the body is wrapped
 * one `data` level down. Every other error, including an ordinary `403`, returns false.
 */
export function isPermissionsChangedError(error: unknown): boolean {
  if (!isRecord(error) || !isRecord(error.response)) return false
  const { status, data } = error.response
  if (status !== 403 || !isRecord(data)) return false
  return carriesSignal(data) || (isRecord(data.data) && carriesSignal(data.data))
}
