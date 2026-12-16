/**
 * Quill 2's `getSemanticHTML()` saves an empty line as `<p></p>` instead of `<p><br></p>`. An
 * empty paragraph has no height, so blank lines vanished once saved and when edited again.
 * This puts the line break back; it is safe to run on any stored rich text, old or new.
 */
export const restoreEmptyLines = (html?: string | null): string =>
  (html ?? '').replace(/<(p|h[1-6])([^>]*)><\/\1>/g, '<$1$2><br></$1>')
