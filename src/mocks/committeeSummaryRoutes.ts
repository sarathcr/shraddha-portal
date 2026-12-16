import type { MockRoute } from './mockRegistry'
import { jsonResponse, queryParam } from './mockRouteUtils'
import { lookupCommittee, match } from './collectionRouteUtils'
import {
  findMonthRecord,
  getMockToday,
  monthSummary,
  monthsInCommitteePeriod,
} from './fixtures/fundCollection.fixture'
import {
  mockVoluntaryContributions,
  toVoluntaryDto,
} from './fixtures/voluntaryContribution.fixture'
import type {
  CommitteeCollectionSummaryDto,
  FundCollectionCommitteeDto,
  FundGroupCollectionDto,
} from '@/modules/finance/types/fundCollection.types'

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)
const transferred = (groups: FundGroupCollectionDto[]): number =>
  sum(groups.map((group) => (group.transfer?.status === 'approved' ? group.transfer.amount : 0)))

/** Derived from the same fixtures as the listings, so the cards always match them */
export const committeeSummary = (
  committee: FundCollectionCommitteeDto,
): CommitteeCollectionSummaryDto => {
  const months = monthsInCommitteePeriod(committee, getMockToday())
  const summaries = months.map((month) => monthSummary(committee.id, month))
  const voluntary = mockVoluntaryContributions.filter((item) => item.committeeId === committee.id)
  const monthlyCollected = sum(summaries.map((month) => month.collectedAmount ?? 0))
  const voluntaryCollected = sum(voluntary.map((item) => toVoluntaryDto(item).collectedAmount))
  const monthGroups = months.flatMap(
    (month) => findMonthRecord(committee.id, month)?.fundGroups ?? [],
  )
  return {
    committeeId: committee.id,
    monthlyCollected,
    monthsCompleted: summaries.filter((month) => month.status === 'completed').length,
    monthsListed: months.length,
    voluntaryCollected,
    voluntaryCount: voluntary.length,
    totalCollected: monthlyCollected + voluntaryCollected,
    totalTransferred:
      transferred(monthGroups) + transferred(voluntary.flatMap((item) => item.fundGroups)),
  }
}

const getSummary: MockRoute['handler'] = (url) => {
  const lookup = lookupCommittee(queryParam(url, 'committeeId'))
  return 'error' in lookup ? lookup.error : jsonResponse(200, committeeSummary(lookup.committee))
}

/** Fund Collection landing summary for one committee year */
export const committeeSummaryRoutes: MockRoute[] = [
  { pathMatcher: match('GET', '\\/summary\\/?(?:\\?|$)'), handler: getSummary },
]
