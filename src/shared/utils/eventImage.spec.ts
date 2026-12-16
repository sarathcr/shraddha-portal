import { describe, expect, it } from 'vitest'
import { eventInitials, validateEventIdentityImage, validateGalleryImage } from './eventImage'

describe('event image validation', () => {
  it('rejects identity files over 5 MB', () => {
    expect(validateEventIdentityImage({ type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 })).toContain(
      '5 MB',
    )
  })

  it('accepts supported identity images at or below 5 MB', () => {
    expect(validateEventIdentityImage({ type: 'image/png', size: 5 * 1024 * 1024 })).toBeNull()
  })

  it('reports gallery filenames and rejects files over 10 MB', () => {
    const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large-photo.jpg', {
      type: 'image/jpeg',
    })
    expect(validateGalleryImage(file)).toContain('large-photo.jpg')
    expect(validateGalleryImage(file)).toContain('10 MB')
  })

  it('generates initials for event fallback avatars', () => {
    expect(eventInitials('Donation Drive')).toBe('DD')
  })
})
