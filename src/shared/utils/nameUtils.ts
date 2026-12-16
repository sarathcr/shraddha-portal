/** Up to two uppercase initials from a person's name, or an em dash when the name is blank. */
export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || '—'

/** Upper-cases the first letter and leaves the rest as typed: "team outing" → "Team outing". */
export const capitalizeFirst = (text: string): string =>
  text ? text.charAt(0).toLocaleUpperCase() + text.slice(1) : text
