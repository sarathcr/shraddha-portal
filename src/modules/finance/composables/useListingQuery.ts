import { computed, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import type { ViewMode } from '@/shared/components/ViewModeToggle.vue'

const VIEWS: readonly ViewMode[] = ['table', 'card']

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback

const searchOf = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** The query without `search`, plus the trimmed term when there is one */
const withSearch = (query: LocationQuery, term: string): LocationQuery => {
  const { search: _omit, ...rest } = query
  return term ? { ...rest, search: term } : rest
}

/**
 * `tab`, `view` and `search` query parameters of a listing page. Missing or unsupported values
 * are corrected with `router.replace`; tab and view changes use `router.push` and keep the rest
 * of the query. Typing a search uses `router.replace`, so keystrokes add no history entries.
 */
export function useListingQuery<Tab extends string = never>(tabs: readonly Tab[] = []) {
  const route = useRoute()
  const router = useRouter()
  // Watchers outlive a navigation away by one tick; never rewrite another page's URL
  const path = route.path

  const normalizeQuery = (query: LocationQuery): LocationQuery => ({
    ...withSearch(query, searchOf(query.search)),
    ...(tabs.length ? { tab: pick(query.tab, tabs, tabs[0]!) } : {}),
    view: pick(query.view, VIEWS, 'table'),
  })

  const tab = computed(() => pick(route.query.tab, tabs, tabs[0]!))
  const view = computed(() => pick(route.query.view, VIEWS, 'table'))
  /** Trimmed search term; empty when there is none */
  const search = computed(() => searchOf(route.query.search))

  const needsCorrection = (query: LocationQuery): boolean =>
    (tabs.length > 0 && query.tab !== tab.value) ||
    query.view !== view.value ||
    ('search' in query && (query.search !== search.value || !search.value))

  const push = async (changes: LocationQuery): Promise<void> => {
    await router.push({ path, query: normalizeQuery({ ...route.query, ...changes }) })
  }

  const setTab = async (value: string | number): Promise<void> => {
    if (value !== tab.value) await push({ tab: String(value) })
  }

  const setView = async (value: ViewMode): Promise<void> => {
    if (value !== view.value) await push({ view: value })
  }

  const setSearch = async (value: string): Promise<void> => {
    const term = value.trim()
    if (term !== search.value)
      await router.replace({ path, query: normalizeQuery(withSearch(route.query, term)) })
  }

  watch(
    () => route.query,
    async (query) => {
      if (route.path === path && needsCorrection(query))
        await router.replace({ path, query: normalizeQuery(query) })
    },
    { immediate: true },
  )

  return { tab, view, search, setTab, setView, setSearch, normalizeQuery }
}
