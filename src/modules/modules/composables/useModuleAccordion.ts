import { computed, ref, watch, type Ref } from 'vue'

const toggled = (ids: Set<string>, id: string): Set<string> => {
  const next = new Set(ids)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

/**
 * Expand state for the root module accordions.
 * - Collapsed by default; only root ids are tracked.
 * - While a search is active every visible root reads as expanded. Toggling during a search
 *   only affects that search (reset when the query changes) and never touches the stored ids,
 *   so clearing the search restores the previous state.
 * - Ids are keyed by module id, so the state survives `loadModules` reloads.
 */
export function useModuleAccordion(searchQuery: Ref<string>) {
  const expandedIds = ref<Set<string>>(new Set())
  const collapsedWhileSearching = ref<Set<string>>(new Set())

  const isSearchActive = computed(() => searchQuery.value.trim().length > 0)

  watch(searchQuery, () => {
    collapsedWhileSearching.value = new Set()
  })

  const isExpanded = (rootId: string): boolean => {
    const id = String(rootId)
    if (isSearchActive.value) return !collapsedWhileSearching.value.has(id)
    return expandedIds.value.has(id)
  }

  const toggleExpand = (rootId: string): void => {
    const id = String(rootId)
    if (isSearchActive.value)
      collapsedWhileSearching.value = toggled(collapsedWhileSearching.value, id)
    else expandedIds.value = toggled(expandedIds.value, id)
  }

  return { expandedIds, isSearchActive, isExpanded, toggleExpand }
}
