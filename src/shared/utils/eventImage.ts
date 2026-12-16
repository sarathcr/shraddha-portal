export const EVENT_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const
export const EVENT_IMAGE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp'
export const EVENT_IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const GALLERY_IMAGE_MAX_BYTES = 10 * 1024 * 1024

export function validateEventIdentityImage(file: Pick<File, 'type' | 'size'>): string | null {
  if (!(EVENT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return 'Event Image must be PNG, JPEG, GIF, or WebP.'
  }
  if (file.size > EVENT_IMAGE_MAX_BYTES) return 'Event Image size must be 5 MB or less.'
  return null
}

export function validateGalleryImage(file: Pick<File, 'type' | 'size'>): string | null {
  if (!(EVENT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return `${file instanceof File ? file.name : 'This file'} is not a supported image. Use PNG, JPEG, GIF, or WebP.`
  }
  if (file.size > GALLERY_IMAGE_MAX_BYTES) {
    return `${file instanceof File ? file.name : 'This file'} exceeds the 10 MB Gallery limit.`
  }
  return null
}

export function eventInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'EV'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function readEventImagePreview(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Could not preview the selected image'))
    reader.readAsDataURL(file)
  })
}
