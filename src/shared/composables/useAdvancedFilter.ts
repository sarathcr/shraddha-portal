import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'
import type {
  FilterFieldConfig,
  FilterValue,
  FilterValues,
} from '@/shared/types/advancedFilter.types'

/** Copies dates and arrays so edits to the draft never reach the applied values */
export function cloneValue(value: FilterValue | undefined): FilterValue {
  if (value instanceof Date) return new Date(value)
  if (Array.isArray(value)) {
    return value.map((v) => (v instanceof Date ? new Date(v) : v)) as FilterValue
  }
  return value ?? null
}

/** Trims text and turns `''`, `[]` and `[null, null]` into `null` */
export function normaliseValue(value: FilterValue | undefined): FilterValue {
  if (typeof value === 'string') return value.trim() || null
  if (Array.isArray(value) && value.every((v) => v === null)) return null
  return cloneValue(value)
}

function valuesEqual(a: FilterValue, b: FilterValue): boolean {
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((v, i) => valuesEqual(v, b[i] as FilterValue))
    )
  }
  return a === b
}

/** Keeps the first field for each key */
export function uniqueFields(fields: FilterFieldConfig[]): FilterFieldConfig[] {
  const seen = new Set<string>()
  return fields.filter((f) => !seen.has(f.key) && seen.add(f.key))
}

function duplicateKeys(fields: FilterFieldConfig[]): string[] {
  const keys = fields.map((f) => f.key)
  return [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))]
}

/** `defaultValue ?? null` for every configured key */
export function buildDefaults(fields: FilterFieldConfig[]): FilterValues {
  return Object.fromEntries(fields.map((f) => [f.key, normaliseValue(f.defaultValue)]))
}

/** Normalises the values of the configured keys; other keys are dropped */
export function normalise(fields: FilterFieldConfig[], values: FilterValues): FilterValues {
  return Object.fromEntries(fields.map((f) => [f.key, normaliseValue(values[f.key])]))
}

/** A filter is active when its value is not empty and differs from its default */
export function countActiveFilters(fields: FilterFieldConfig[], values: FilterValues): number {
  return uniqueFields(fields).filter((f) => {
    const value = normaliseValue(values[f.key])
    return value !== null && !valuesEqual(value, normaliseValue(f.defaultValue))
  }).length
}

/**
 * Draft state for the Advanced Filter: the drawer edits `draft`, and only
 * `apply()` / `reset()` produce values for the host page.
 */
export function useAdvancedFilter(
  fields: MaybeRefOrGetter<FilterFieldConfig[]>,
  modelValue: MaybeRefOrGetter<FilterValues>,
) {
  const resolvedFields = computed(() => uniqueFields(toValue(fields)))
  const defaults = computed(() => buildDefaults(resolvedFields.value))
  const draft = ref<FilterValues>({})

  watch(
    () => duplicateKeys(toValue(fields)),
    (keys) => {
      if (!import.meta.env.DEV) return
      keys.forEach((key) =>
        console.warn(`[AdvancedFilter] Duplicate field key "${key}"; only the first is rendered.`),
      )
    },
    { immediate: true },
  )

  /** Re-seeds the draft from the applied values, falling back to defaults */
  function seed(): void {
    const applied = toValue(modelValue) ?? {}
    draft.value = Object.fromEntries(
      resolvedFields.value.map((f) => [
        f.key,
        cloneValue(applied[f.key] !== undefined ? applied[f.key] : defaults.value[f.key]),
      ]),
    )
  }

  function apply(): FilterValues {
    return normalise(resolvedFields.value, draft.value)
  }

  function reset(): FilterValues {
    draft.value = buildDefaults(resolvedFields.value)
    return buildDefaults(resolvedFields.value)
  }

  seed()

  return { fields: resolvedFields, defaults, draft, seed, apply, reset }
}
