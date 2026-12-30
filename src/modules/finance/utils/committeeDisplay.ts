import { formatDate } from '@/shared/utils/dateUtils'
import type { BadgeTone } from '@/shared/components/AppBadge.vue'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

/** `Jan 1, 2026 – Dec 31, 2026` in the application date format */
export const committeePeriodLabel = (committee: FundCollectionCommitteeDto): string =>
  `${formatDate(committee.startDate)} – ${formatDate(committee.endDate)}`

export const committeeStatusLabel = (committee: FundCollectionCommitteeDto): string =>
  committee.isActive ? 'Active' : 'Inactive'

export const committeeStatusTone = (committee: FundCollectionCommitteeDto): BadgeTone =>
  committee.isActive ? 'success' : 'neutral'

export const inactiveCommitteeNotice = (committee: FundCollectionCommitteeDto): string =>
  `Committee ${committee.year} is inactive. Its contributions are view-only.`

/** A committee whose start date is after today (local date) */
export const isUpcomingCommittee = (
  committee: Pick<FundCollectionCommitteeDto, 'startDate'>,
  today = new Date(),
): boolean => {
  if (!committee.startDate) return false
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return committee.startDate.slice(0, 10) > iso
}

/** The upcoming committee that starts first, if any */
export const earliestUpcomingCommittee = (
  committees: FundCollectionCommitteeDto[],
): FundCollectionCommitteeDto | undefined =>
  committees
    .filter((committee) => isUpcomingCommittee(committee))
    .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''))[0]

/** Why the amount can't be changed; adds a hint when no committee is upcoming */
export const amountLockedNotice = (
  committee: FundCollectionCommitteeDto,
  anyUpcoming: boolean,
): string =>
  anyUpcoming
    ? `The monthly collection amount can only be set before committee ${committee.year} starts.`
    : 'You can only set the monthly collection amount before the committee year starts. Create a new committee to set the amount.'
