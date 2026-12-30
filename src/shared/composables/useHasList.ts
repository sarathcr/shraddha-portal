import { ref, watch, type Ref } from 'vue'

export interface HasListOptions {
  /** The last load finished without an error */
  isSettled: () => boolean
  isEmpty: () => boolean
  /** A search or filter is applied, so an empty result does not mean there is no data */
  isFiltered: () => boolean
}

/**
 * Whether a list page has anything to search, filter or switch views of. Off until a load finds
 * records, so the toolbar never flashes on an empty page; while loading, after an error and when a
 * filter matches nothing it keeps its last value, so the user can still change the filter.
 */
export function useHasList({ isSettled, isEmpty, isFiltered }: HasListOptions): Ref<boolean> {
  const hasList = ref(isFiltered())
  watch(
    () => ({ settled: isSettled(), empty: isEmpty() }),
    ({ settled, empty }) => {
      if (!settled) return
      if (!empty) hasList.value = true
      else if (!isFiltered()) hasList.value = false
    },
    { immediate: true },
  )
  return hasList
}
