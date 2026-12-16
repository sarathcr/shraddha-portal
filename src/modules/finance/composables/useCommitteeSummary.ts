import { ref, watch, type Ref } from 'vue'
import { fundCollectionService } from '../services/fundCollectionService'
import { getApiErrorMessage } from '../services/apiError'
import type { CommitteeCollectionSummaryDto } from '../types/fundCollection.types'

/** Committee year totals; reloads when the committee changes, never on tab or view changes */
export function useCommitteeSummary(committeeId: Ref<string | null>) {
  const summary = ref<CommitteeCollectionSummaryDto | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const load = async (): Promise<void> => {
    const id = committeeId.value
    if (!id) return
    loading.value = true
    error.value = null
    try {
      const result = await fundCollectionService.getSummary(id)
      // A newer committee may have been selected meanwhile
      if (id === committeeId.value) summary.value = result
    } catch (err) {
      summary.value = null
      error.value = getApiErrorMessage(err, 'Unable to load the summary.')
    } finally {
      loading.value = false
    }
  }

  watch(committeeId, load, { immediate: true })

  return { summary, loading, error, load }
}
