/** True when rich text has no visible content, e.g. `<p><br></p>` or `<p>&nbsp;</p>` from the editor. */
export const isRichTextEmpty = (html?: string | null): boolean =>
  !html
    ?.replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|\u00a0/g, ' ')
    .trim()

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Turns textarea input into the HTML that comments are stored and shown as: blank lines start a
 * new paragraph and single line breaks are kept. Whitespace-only input gives an empty string.
 */
export const plainTextToHtml = (text?: string | null): string => {
  const normalized = (text ?? '').replace(/\r\n?/g, '\n').trim()
  if (!normalized) return ''
  return normalized
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escapeHtml(paragraph.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

/**
 * Plain-text preview of stored rich text, for cards and other places that never render HTML:
 * tags become spaces, `&nbsp;` and the common entities are decoded, and whitespace is collapsed.
 */
export const richTextToPlain = (html?: string | null): string =>
  (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;| /g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
