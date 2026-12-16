/** Normalize configured service API roots without changing their route prefix. */
export const normalizeUrl = (url?: string): string => url?.trim().replace(/\/+$/, '') ?? ''

const configured = (value: string | undefined, name: string): string => {
  const url = normalizeUrl(value)
  if (!url) throw new Error(`${name} must be configured with a complete service API root.`)
  return url
}

export const SECURITY_API_BASE_URL = configured(
  import.meta.env.VITE_SECURITY_API_URL,
  'VITE_SECURITY_API_URL',
)
export const COMMITTEE_API_BASE_URL = configured(
  import.meta.env.VITE_COMMITTEE_API_URL,
  'VITE_COMMITTEE_API_URL',
)
export const APPROVAL_API_BASE_URL = configured(
  import.meta.env.VITE_APPROVAL_API_URL,
  'VITE_APPROVAL_API_URL',
)
export const FINANCE_API_BASE_URL = configured(
  import.meta.env.VITE_FINANCE_API_URL,
  'VITE_FINANCE_API_URL',
)

/**
 * The security service serves uploads from its own host (e.g. `...-security.runasp.net`), not
 * through the gateway. Set VITE_SECURITY_SERVICE_URL to override the derived host.
 */
export const SECURITY_SERVICE_BASE_URL =
  normalizeUrl(import.meta.env.VITE_SECURITY_SERVICE_URL) ||
  SECURITY_API_BASE_URL.replace(/\/api\/authorization$/i, '').replace(/-gateway\./i, '-security.')

/** The gateway serves committee-related requests at a different root. */
export const GATEWAY_BASE_URL = COMMITTEE_API_BASE_URL.replace(/\/api\/committee$/i, '')
