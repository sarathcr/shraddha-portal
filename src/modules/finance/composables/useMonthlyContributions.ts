import type { Ref } from 'vue'
import { fundCollectionService } from '../services/fundCollectionService'
import { useCommitteeListing } from './useCommitteeListing'

/** Monthly listing of a committee; the API returns the bounded months, newest first */
export function useMonthlyContributions(committeeId: Ref<string | null>) {
  const { items, ...rest } = useCommitteeListing(
    committeeId,
    (id) => fundCollectionService.getMonthly(id),
    'Failed to load monthly contributions.',
  )
  return { months: items, ...rest }
}
