import { describe, it, expect } from 'vitest'
import {
  EDITOR_IMAGE_ERROR,
  EDITOR_IMAGE_MAX_BYTES,
  SAFE_IMAGE_SRC,
  readFileAsDataUrl,
  validateEditorImage,
} from './editorImage'

describe('editorImage', () => {
  it.each(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])(
    'accepts a %s up to 1 MB',
    (type) => {
      expect(validateEditorImage({ type, size: 300 * 1024 })).toBeNull()
      expect(validateEditorImage({ type, size: EDITOR_IMAGE_MAX_BYTES })).toBeNull()
    },
  )

  it('rejects an image over 1 MB', () => {
    expect(validateEditorImage({ type: 'image/png', size: 3 * 1024 * 1024 })).toBe(
      EDITOR_IMAGE_ERROR,
    )
  })

  it.each(['application/pdf', 'image/svg+xml', 'image/bmp', ''])('rejects %s files', (type) => {
    expect(validateEditorImage({ type, size: 1000 })).toBe(EDITOR_IMAGE_ERROR)
  })

  it('allows only embedded raster images and https sources', () => {
    expect(SAFE_IMAGE_SRC.test('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    expect(SAFE_IMAGE_SRC.test('https://cdn.example.org/a.png')).toBe(true)
    expect(SAFE_IMAGE_SRC.test('http://example.org/a.png')).toBe(false)
    expect(SAFE_IMAGE_SRC.test('javascript:alert(1)')).toBe(false)
    expect(SAFE_IMAGE_SRC.test('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(SAFE_IMAGE_SRC.test('data:text/html;base64,PHNjcmlwdD4=')).toBe(false)
  })

  it('reads a file as a data URL', async () => {
    const url = await readFileAsDataUrl(new Blob(['hi'], { type: 'image/png' }))
    expect(url).toMatch(/^data:image\/png;base64,/)
  })
})
