import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import {
  cloneValue,
  countActiveFilters,
  normaliseValue,
  uniqueFields,
  useAdvancedFilter,
} from './useAdvancedFilter'
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'

const fields: FilterFieldConfig[] = [
  { key: 'name', type: 'text', label: 'Name' },
  { key: 'status', type: 'select', label: 'Status', defaultValue: 'active' },
  { key: 'roles', type: 'multiselect', label: 'Roles' },
  { key: 'joined', type: 'daterange', label: 'Joined' },
]

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('normaliseValue', () => {
  it('trims text and turns whitespace-only text into null', () => {
    expect(normaliseValue('  Asha ')).toBe('Asha')
    expect(normaliseValue('   ')).toBeNull()
    expect(normaliseValue('')).toBeNull()
  })

  it('turns empty arrays and the [null, null] range into null', () => {
    expect(normaliseValue([])).toBeNull()
    expect(normaliseValue([null, null])).toBeNull()
    const start = new Date(2026, 0, 1)
    expect(normaliseValue([start, null])).toEqual([start, null])
  })

  it('keeps numbers, booleans and dates, and maps undefined to null', () => {
    expect(normaliseValue(0)).toBe(0)
    expect(normaliseValue(false)).toBe(false)
    expect(normaliseValue(undefined)).toBeNull()
    const d = new Date(2026, 4, 2)
    const out = normaliseValue(d)
    expect(out).toEqual(d)
    expect(out).not.toBe(d)
  })
})

describe('cloneValue', () => {
  it('copies dates inside arrays and the arrays themselves', () => {
    const range: [Date, Date] = [new Date(2026, 0, 1), new Date(2026, 0, 5)]
    const copy = cloneValue(range) as Date[]
    expect(copy).toEqual(range)
    expect(copy).not.toBe(range)
    expect(copy[0]).not.toBe(range[0])
    const list = ['a', 'b']
    expect(cloneValue(list)).not.toBe(list)
  })
})

describe('uniqueFields', () => {
  it('keeps only the first field for a key', () => {
    const dup = [...fields, { key: 'status', type: 'text', label: 'Dup' } as FilterFieldConfig]
    expect(uniqueFields(dup).map((f) => f.label)).toEqual(['Name', 'Status', 'Roles', 'Joined'])
  })
})

describe('countActiveFilters', () => {
  const countFields: FilterFieldConfig[] = [
    { key: 'status', type: 'select', label: 'Status' },
    { key: 'roles', type: 'multiselect', label: 'Roles' },
    { key: 'type', type: 'select', label: 'Type', defaultValue: 'all' },
  ]

  it('ignores empty values and values equal to the default (spec scenario)', () => {
    expect(countActiveFilters(countFields, { status: 'active', roles: [], type: 'all' })).toBe(1)
  })

  it('counts each non-default, non-empty value', () => {
    expect(
      countActiveFilters(countFields, { status: 'active', roles: ['admin'], type: 'employee' }),
    ).toBe(3)
    expect(countActiveFilters(countFields, {})).toBe(0)
  })

  it('compares dates and arrays by value against defaults', () => {
    const day = new Date(2026, 1, 3)
    const withDefaults: FilterFieldConfig[] = [
      { key: 'd', type: 'date', label: 'D', defaultValue: day },
      { key: 'r', type: 'multiselect', label: 'R', defaultValue: ['a'] },
    ]
    expect(countActiveFilters(withDefaults, { d: new Date(day), r: ['a'] })).toBe(0)
    expect(countActiveFilters(withDefaults, { d: new Date(2026, 1, 4), r: ['b'] })).toBe(2)
    expect(countActiveFilters(withDefaults, { d: 'text', r: ['a', 'b'] })).toBe(2)
    expect(countActiveFilters(withDefaults, { d: day, r: 'a' })).toBe(1)
  })
})

describe('useAdvancedFilter', () => {
  it('seeds the draft from modelValue, falling back to defaults', () => {
    const { draft, defaults } = useAdvancedFilter(fields, { name: 'Asha', extra: 'x' })
    expect(defaults.value).toEqual({ name: null, status: 'active', roles: null, joined: null })
    expect(draft.value).toEqual({ name: 'Asha', status: 'active', roles: null, joined: null })
  })

  it('treats a missing modelValue as no applied values', () => {
    const { draft } = useAdvancedFilter(fields, () => undefined as unknown as FilterValues)
    expect(draft.value.status).toBe('active')
  })

  it('isolates the draft from the applied values', () => {
    const applied: FilterValues = { roles: ['admin'], joined: [new Date(2026, 0, 1), null] }
    const { draft } = useAdvancedFilter(fields, applied)
    ;(draft.value.roles as string[]).push('editor')
    ;(draft.value.joined as Date[])[0]!.setFullYear(2020)
    expect(applied.roles).toEqual(['admin'])
    expect((applied.joined as Date[])[0]!.getFullYear()).toBe(2026)
  })

  it('apply() normalises the draft with one entry per configured key', () => {
    const { draft, apply } = useAdvancedFilter(fields, {})
    draft.value.name = '  Meera '
    draft.value.roles = []
    draft.value.joined = [null, null]
    expect(apply()).toEqual({ name: 'Meera', status: 'active', roles: null, joined: null })
  })

  it('reset() restores defaults in the draft and returns them', () => {
    const { draft, reset } = useAdvancedFilter(fields, { name: 'x', status: 'inactive' })
    expect(reset()).toEqual({ name: null, status: 'active', roles: null, joined: null })
    expect(draft.value).toEqual({ name: null, status: 'active', roles: null, joined: null })
  })

  it('seed() discards draft edits and re-reads the latest applied values', () => {
    const applied = ref<FilterValues>({ status: 'active' })
    const { draft, seed } = useAdvancedFilter(fields, applied)
    draft.value.status = 'inactive'
    applied.value = { status: 'pending' }
    seed()
    expect(draft.value.status).toBe('pending')
  })

  it('warns once per duplicate key in development', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const list = ref<FilterFieldConfig[]>([...fields, { key: 'name', type: 'text', label: 'N2' }])
    const { fields: resolved } = useAdvancedFilter(list, {})
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toContain('"name"')
    expect(resolved.value).toHaveLength(4)
    list.value = [...fields]
    await nextTick()
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('does not warn outside development', () => {
    vi.stubEnv('DEV', false)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    useAdvancedFilter([...fields, fields[0]!], {})
    expect(warn).not.toHaveBeenCalled()
  })
})
