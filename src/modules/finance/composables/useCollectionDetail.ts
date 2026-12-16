import { computed, onMounted, ref, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getApiErrorMessage, getApiErrorStatus } from '../services/apiError'
import { useFundAccess } from './useFundAccess'
import { useMemberAmounts } from './useMemberAmounts'
import { useTreasurerTransfer } from './useTreasurerTransfer'
import type { FundCollectionCommitteeDto, FundCollectionTab } from '../types/fundCollection.types'

type DetailWithCommittee = { committee: FundCollectionCommitteeDto }

const queryString = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : null

/** Loads one details record; a `404` becomes `notFound`, other failures `error` */
export function useDetailLoader<T>(fetch: () => Promise<T>) {
  const detail = ref<T | null>(null) as Ref<T | null>
  const loading = ref(true)
  const error = ref<string | null>(null)
  const notFound = ref(false)

  const load = async (): Promise<void> => {
    loading.value = true
    error.value = null
    notFound.value = false
    try {
      detail.value = await fetch()
    } catch (err) {
      detail.value = null
      if (getApiErrorStatus(err) === 404) notFound.value = true
      else error.value = getApiErrorMessage(err, 'Failed to load the details.')
    } finally {
      loading.value = false
    }
  }

  return { detail, loading, error, notFound, load }
}

/**
 * Shared behaviour of the monthly and voluntary details pages: load with a `404` state,
 * committee-status gating, member amounts, treasurer transfers, and Back to the landing tab keeping the listing state.
 */
export function useCollectionDetail<T extends DetailWithCommittee>(options: {
  tab: FundCollectionTab
  fetch: () => Promise<T>
  /** Key of member amounts: the month or the voluntary contribution id */
  period: () => string
}) {
  const route = useRoute()
  const router = useRouter()

  const { detail, loading, error, notFound, load } = useDetailLoader(options.fetch)

  const committee = computed(() => detail.value?.committee ?? null)
  const committeeId = computed(() => committee.value?.id ?? queryString(route.query.committeeId))
  const access = useFundAccess(committee)
  const collection = { kind: options.tab, key: computed(options.period), committeeId, reload: load }
  const amounts = useMemberAmounts(collection)
  const transfers = useTreasurerTransfer(collection)

  const goBack = async (): Promise<void> => {
    const view = queryString(route.query.view) ?? 'table'
    const search = queryString(route.query.search)
    await router.push({
      path: '/admin/finance/fund-collection',
      query: {
        ...(committeeId.value ? { committeeId: committeeId.value } : {}),
        tab: options.tab,
        view,
        ...(search ? { search } : {}),
      },
    })
  }

  onMounted(load)

  return {
    detail,
    loading,
    error,
    notFound,
    load,
    committee,
    committeeId,
    goBack,
    amounts,
    transfers,
    ...access,
  }
}
