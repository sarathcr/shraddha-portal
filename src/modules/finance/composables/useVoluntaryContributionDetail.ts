import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { fundCollectionService } from '../services/fundCollectionService'
import { useCollectionDetail } from './useCollectionDetail'

/** Voluntary Contribution Details: the contribution, its fund groups and member requests */
export function useVoluntaryContributionDetail() {
  const route = useRoute()
  const id = computed(() => String(route.params.id))
  return useCollectionDetail({
    tab: 'voluntary',
    fetch: () => fundCollectionService.getVoluntaryDetail(id.value),
    period: () => id.value,
  })
}
