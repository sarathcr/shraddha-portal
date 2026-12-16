import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import { useAppToast } from '@/shared/composables/useAppToast'
import { financeCommitteeService } from '../services/financeCommitteeService'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

/** Committee list state: `fetch` throws nothing and leaves the reason in `error` */
function useCommitteeList() {
  const committees = ref<FundCollectionCommitteeDto[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  const fetch = async (): Promise<boolean> => {
    loading.value = true
    error.value = null
    try {
      committees.value = await financeCommitteeService.listCommittees()
      return true
    } catch (err) {
      committees.value = []
      error.value = err instanceof Error && err.message ? err.message : 'Failed to load committees.'
      return false
    } finally {
      loading.value = false
      loaded.value = true
    }
  }

  return { committees, loading, loaded, error, fetch }
}

const notFoundToast = (fallback: FundCollectionCommitteeDto) => ({
  severity: 'info' as const,
  summary: 'Committee not found',
  detail: `The requested committee was not found. Showing ${fallback.year}.`,
  life: 4000,
})

/**
 * Selected committee for Finance pages. The `committeeId` query parameter is the state store:
 * defaulting or correcting it uses `router.replace`, a user change uses `router.push`.
 */
export interface CommitteeSelectionOptions {
  /** Applied to every query this composable writes, e.g. to keep a valid `tab` and `view` */
  normalizeQuery?: (query: LocationQuery) => LocationQuery
  /** Picks the default committee; the Active one (or the newest) when it returns nothing */
  preferDefault?: (
    committees: FundCollectionCommitteeDto[],
  ) => FundCollectionCommitteeDto | undefined
}

/** The preferred committee, else the Active one, else the newest */
const pickDefault = (
  committees: FundCollectionCommitteeDto[],
  prefer?: CommitteeSelectionOptions['preferDefault'],
): FundCollectionCommitteeDto | null =>
  prefer?.(committees) ??
  committees.find((committee) => committee.isActive) ??
  committees[0] ??
  null

export function useCommitteeSelection(options: CommitteeSelectionOptions = {}) {
  const route = useRoute()
  const router = useRouter()
  const toast = useAppToast()
  // Watchers outlive a navigation away by one tick; never rewrite another page's URL
  const path = route.path

  const list = useCommitteeList()
  const { committees, loading, loaded, error } = list

  const queryCommitteeId = computed(() => {
    const value = route.query.committeeId
    return typeof value === 'string' && value ? value : null
  })

  const selectedCommittee = computed(
    () => committees.value.find((committee) => committee.id === queryCommitteeId.value) ?? null,
  )
  const selectedCommitteeId = computed(() => selectedCommittee.value?.id ?? null)

  const defaultCommittee = computed(() => pickDefault(committees.value, options.preferDefault))

  // Merges the current query, so a committee change never drops the tab or view
  const withCommittee = (id: string): LocationQuery => {
    const query: LocationQuery = { ...route.query, committeeId: id }
    return options.normalizeQuery ? options.normalizeQuery(query) : query
  }

  const resolveSelection = async (): Promise<void> => {
    const fallback = defaultCommittee.value
    if (selectedCommittee.value || !fallback) return
    if (queryCommitteeId.value) toast.add(notFoundToast(fallback))
    await router.replace({ path, query: withCommittee(fallback.id) })
  }

  const load = async (): Promise<void> => {
    if (await list.fetch()) await resolveSelection()
  }

  const selectCommittee = async (id: string | null | undefined): Promise<void> => {
    if (!id || id === queryCommitteeId.value) return
    await router.push({ path, query: withCommittee(id) })
  }

  // Back/forward can land on a URL without (or with a stale) committeeId
  watch(queryCommitteeId, async () => {
    if (route.path === path && loaded.value && !loading.value) await resolveSelection()
  })

  return {
    committees,
    selectedCommittee,
    selectedCommitteeId,
    loading,
    loaded,
    error,
    load,
    retry: load,
    selectCommittee,
  }
}
