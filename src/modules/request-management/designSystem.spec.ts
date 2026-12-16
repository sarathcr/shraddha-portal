import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Read from disk: Vitest does not process CSS, so a `?raw` import comes back empty
const tokensCss = readFileSync(resolve(process.cwd(), 'src/assets/design-tokens.css'), 'utf8')

/**
 * Request screens style only with design tokens and shared component variants, so a missing
 * variant or token is added to the shared layer instead of being patched in this module.
 */
const sources = Object.entries(
  import.meta.glob('./**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<
    string,
    string
  >,
)

/** Every class token in `class="..."`, plus the quoted strings inside `:class="..."` bindings. */
function classTokens(source: string): string[] {
  const template = source.slice(source.indexOf('<template>'), source.lastIndexOf('</template>'))
  const tokens: string[] = []
  for (const [, bound, value] of template.matchAll(/\s(:?)class="([^"]*)"/g)) {
    const strings = bound ? [...value!.matchAll(/'([^']*)'/g)].map((m) => m[1]!) : [value!]
    strings.forEach((str) => tokens.push(...str.split(/\s+/).filter(Boolean)))
  }
  return tokens
}

const DEFINED_TOKENS = new Set(
  [...tokensCss.matchAll(/--[a-z-]+?-shr-([a-z0-9-]+):/g)].map((m) => m[1]),
)

/** Names after `-shr-` that no `--*-shr-*` custom property defines, e.g. `rounded-shr-6` -> `6` */
const unresolvedTokens = (tokens: string[]): string[] =>
  tokens
    .map((t) => /-shr-([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/\d+)?$/.exec(t)?.[1])
    .filter((name): name is string => !!name && !DEFINED_TOKENS.has(name))

// The structural `content-['']` that draws the timeline rail is the one allowed arbitrary value
const ALLOWED = new Set(["before:content-['']"])

const isOneOff = (token: string): boolean =>
  !ALLOWED.has(token) &&
  (/(^|:)!/.test(token) || // !important override
    /-\[/.test(token) || // arbitrary value, e.g. text-[11px]
    /^\[&/.test(token) || // arbitrary variant, e.g. [&_ul]:list-disc
    /(^|:)(bg|text|border)-(white|black)(\/|$)/.test(token)) // raw colour instead of a token

describe('request-management design-system conformance', () => {
  it('scans every module screen and component', () => {
    expect(sources.length).toBeGreaterThanOrEqual(15)
  })

  it.each(sources)('%s uses no one-off values or ! overrides', (_path, source) => {
    expect(classTokens(source).filter(isOneOff)).toEqual([])
  })

  it('detects the patterns it guards against', () => {
    const sample = `<template><div class="!h-9 text-[11px] [&_ul]:pl-5 bg-white ok"
      :class="cond ? 'hover:!bg-semantic-success/90' : 'text-neutral-text'"></div></template>`
    expect(classTokens(sample).filter(isOneOff)).toEqual([
      '!h-9',
      'text-[11px]',
      '[&_ul]:pl-5',
      'bg-white',
      'hover:!bg-semantic-success/90',
    ])
  })

  it.each(sources)('%s uses shared controls instead of raw buttons', (_path, source) => {
    expect(source).not.toMatch(/<button[\s>]/)
  })

  it.each(sources)(
    '%s uses AppAlert or -light tokens instead of semantic tints',
    (_path, source) => {
      expect(classTokens(source).filter((t) => /(^|:)bg-semantic-[a-z]+\/\d+$/.test(t))).toEqual([])
    },
  )

  it.each(sources)('%s only uses -shr- classes that resolve to a design token', (_path, source) => {
    expect(unresolvedTokens(classTokens(source))).toEqual([])
  })

  it('flags -shr- classes with no matching token', () => {
    expect(unresolvedTokens(['rounded-shr-6', 'rounded-shr-8', 'p-shr-md', 'gap-shr-9xl'])).toEqual(
      ['6', '9xl'],
    )
  })

  describe('detail-page cards use SectionCard', () => {
    const DETAIL_FILES = [
      'views/RequestDetailView.vue',
      'views/ApprovalDetailView.vue',
      'components/ApprovalHeaderCard.vue',
      'components/ApprovalDecisionPanel.vue',
      'components/RequesterResolutionPanel.vue',
      'components/ApprovalRevokePanel.vue',
      'components/RequestHistoryCard.vue',
      'components/RequestSummaryCard.vue',
      'components/CancellationReviewPanel.vue',
    ]
    const detailSources = sources.filter(([path]) => DETAIL_FILES.some((f) => path.endsWith(f)))

    it('covers both detail views and their panels', () => {
      expect(detailSources).toHaveLength(DETAIL_FILES.length)
    })

    it.each(detailSources)('%s has no hand-built card classes', (_path, source) => {
      const template = source.slice(source.indexOf('<template>'))
      const cards = [...template.matchAll(/class="([^"]*)"/g)]
        .map((m) => m[1]!.split(/\s+/))
        .filter(
          (t) => t.includes('rounded-shr-12') && t.includes('border') && t.includes('p-shr-lg'),
        )
      expect(cards).toEqual([])
      expect(template).not.toMatch(/\bborder-2\b|\bshadow-sm\b/)
    })
  })

  it('keeps detail screens full width', () => {
    sources
      .filter(([path]) => /DetailView\.vue$/.test(path))
      .forEach(([path, source]) => {
        expect(source, path).not.toMatch(/max-w-5xl|mx-auto/)
      })
  })
})
