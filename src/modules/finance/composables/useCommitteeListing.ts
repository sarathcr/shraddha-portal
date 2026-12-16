import { ref, watch, type Ref } from 'vue'
import { getApiErrorMessage } from '../services/apiError'

/**
 * Loads a committee's listing and reloads when the committee (or the optional search) changes;
 * only the latest request updates the list.
 */
export function useCommitteeListing<T>(
  committeeId: Ref<string | null>,
  fetcher: (committeeId: string, search: string) => Promise<T[]>,
  errorMessage: string,
  search?: Ref<string>,
) {
  const items = ref<T[]>([]) as Ref<T[]>
  const loading = ref(false)
  const error = ref<string | null>(null)

  let latest = 0

  const fetch = async (): Promise<void> => {
    const id = committeeId.value
    if (!id) return
    const request = ++latest
    loading.value = true
    error.value = null
    try {
      const result = await fetcher(id, search?.value ?? '')
      if (request === latest) items.value = result
    } catch (err) {
      if (request !== latest) return
      items.value = []
      error.value = getApiErrorMessage(err, errorMessage)
    } finally {
      if (request === latest) loading.value = false
    }
  }

  watch([committeeId, () => search?.value], fetch, { immediate: true })

  return { items, loading, error, fetch }
}
