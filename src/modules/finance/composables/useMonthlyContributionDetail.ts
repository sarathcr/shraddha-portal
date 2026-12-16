import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { fundCollectionService } from '../services/fundCollectionService'
import { formatMonth } from '../utils/collectionDisplay'
import { useCollectionDetail } from './useCollectionDetail'

/** Monthly Contribution Details: the month (generated automatically), amounts and transfers */
export function useMonthlyContributionDetail() {
  const route = useRoute()
  const month = computed(() => String(route.params.month))
  const monthLabel = computed(() => formatMonth(month.value))

  const base = useCollectionDetail({
    tab: 'monthly',
    fetch: () =>
      fundCollectionService.getMonthlyDetail(month.value, String(route.query.committeeId ?? '')),
    period: () => month.value,
  })

  return { ...base, month, monthLabel }
}
