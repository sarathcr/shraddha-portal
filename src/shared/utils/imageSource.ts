import { GATEWAY_BASE_URL } from '@/api/apiConfig'

export const normalizeImageSource = (value: unknown, fallbackMime = 'image/jpeg'): string => {
  if (typeof value !== 'string') {
    if (Array.isArray(value) && value.every((part) => typeof part === 'number')) {
      try {
        let binary = ''
        for (let index = 0; index < value.length; index += 8192) {
          binary += String.fromCharCode(...value.slice(index, index + 8192))
        }
        return `data:${fallbackMime};base64,${btoa(binary)}`
      } catch {
        return ''
      }
    }
    return ''
  }

  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^(?:data:image\/|blob:|https?:\/\/)/i.test(trimmed)) return trimmed

  if (/^\/\//.test(trimmed)) return `https:${trimmed}`

  if (/^(?:\/)?uploads(?:\/|$)/i.test(trimmed)) return ''

  if (GATEWAY_BASE_URL) {
    if (trimmed.startsWith('/')) {
      try {
        return new URL(trimmed, GATEWAY_BASE_URL).toString()
      } catch {
        // Fall through to the relative URL handling below.
      }
    }

    if (!trimmed.includes('/') || !trimmed.includes('.')) {
      // Leave short values to the base64 check below instead of guessing.
    } else {
      try {
        return new URL(trimmed, `${GATEWAY_BASE_URL}/`).toString()
      } catch {
        // Fall through to the base64 check below.
      }
    }
  }

  const base64 = trimmed.replace(/\s/g, '')
  if (base64.length >= 8 && /^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    return `data:${fallbackMime};base64,${base64}`
  }

  return trimmed
}
