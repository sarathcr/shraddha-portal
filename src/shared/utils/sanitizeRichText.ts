import DOMPurify from 'dompurify'
import { SAFE_IMAGE_SRC } from '@/shared/utils/editorImage'

/**
 * Matches what `RichTextEditor` produces (Quill's semantic HTML). Anything else, including
 * scripts, event handlers and inline styles, is removed from stored content before it renders.
 */
const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    'p',
    'br',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'sub',
    'sup',
    'ul',
    'ol',
    'li',
    'a',
    'span',
    'blockquote',
    'pre',
    'code',
    'img',
  ],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'class'],
  ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i,
  // The URI check covers every attribute not listed as URI-safe, so these need exempting
  ADD_URI_SAFE_ATTR: ['target', 'rel'],
}

// Only Quill's alignment and indent classes are kept; any other class is removed
const EDITOR_CLASS = /^ql-(?:align-(?:center|right|justify)|indent-[1-8])$/

// A dedicated instance, so these hooks never affect DOMPurify used elsewhere
const purifier = DOMPurify(window)
purifier.addHook('uponSanitizeAttribute', (node, data) => {
  if (data.attrName === 'class') {
    const kept = data.attrValue.split(/\s+/).filter((c) => EDITOR_CLASS.test(c))
    data.attrValue = kept.join(' ')
    data.keepAttr = kept.length > 0
  } else if (data.attrName === 'src') {
    // Images may only embed PNG, JPEG, GIF or WebP data, or load over https
    data.keepAttr = node.nodeName === 'IMG' && SAFE_IMAGE_SRC.test(data.attrValue.trim())
  }
})
purifier.addHook('afterSanitizeAttributes', (node) => {
  // An image whose source was rejected has nothing safe left to show
  if (node.nodeName === 'IMG' && !node.getAttribute('src')) node.remove()
})

/** Stored rich text reduced to the formatting and images the editor itself can produce. */
export const sanitizeRichText = (html?: string | null): string =>
  html ? purifier.sanitize(html, SANITIZE_CONFIG) : ''
