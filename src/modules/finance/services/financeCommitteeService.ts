import { getCommittee } from '@/modules/committee/services/committee.services'
import type { Committee } from '@/modules/committee/types/committee.types'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

const toFundGroupCommittee = (committee: Committee): FundCollectionCommitteeDto => ({
  id: committee.id,
  year: committee.year,
  startDate: committee.startDate ?? null,
  endDate: committee.endDate ?? null,
  isActive: Boolean(committee.isActive),
})

/** Newest first: year descending, then start date descending, whatever order the server uses */
export const compareCommitteesNewestFirst = (
  a: FundCollectionCommitteeDto,
  b: FundCollectionCommitteeDto,
): number =>
  b.year.localeCompare(a.year, undefined, { numeric: true }) ||
  (b.startDate ?? '').localeCompare(a.startDate ?? '')

export const financeCommitteeService = {
  /** Every committee (page size -1) as the Finance committee summary, newest first */
  async listCommittees(): Promise<FundCollectionCommitteeDto[]> {
    const response = await getCommittee(1, -1, [{ active: 'year', direction: 'desc' }])
    if (!response.succeeded) throw new Error(response.message || 'Failed to fetch committees')
    return (response.data ?? []).map(toFundGroupCommittee).sort(compareCommitteesNewestFirst)
  },
}
