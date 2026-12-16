/** Inline images in rich-text content: what the editor accepts and what the renderer allows. */

export const EDITOR_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const
export const EDITOR_IMAGE_MAX_BYTES = 1024 * 1024

export const EDITOR_IMAGE_ERROR = 'Images must be PNG, JPEG, GIF, or WebP files up to 1 MB.'

/** `src` values `RichTextContent` keeps on an `<img>`: an embedded PNG/JPEG/GIF/WebP, or https. */
export const SAFE_IMAGE_SRC =
  /^(?:data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+|https:\/\/\S+)$/i

/** Returns the reason a file cannot be embedded, or null when it can. */
export function validateEditorImage(file: Pick<File, 'type' | 'size'>): string | null {
  const allowedType = (EDITOR_IMAGE_TYPES as readonly string[]).includes(file.type)
  return allowedType && file.size <= EDITOR_IMAGE_MAX_BYTES ? null : EDITOR_IMAGE_ERROR
}

export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the image'))
    reader.readAsDataURL(file)
  })
}
