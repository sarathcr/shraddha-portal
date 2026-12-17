import type { MockRoute } from './mockRegistry'
import { apiError, jsonResponse, parseJsonBody, pathSegment, queryParam } from './mockRouteUtils'
import {
  findMonthRecord,
  getMockToday,
  inactiveCommitteeError,
  monthSummary,
  monthsInCommitteePeriod,
} from './fixtures/fundCollection.fixture'
import {
  MARK_NOT_PAID_PATH,
  MARK_PAID_PATH,
  MEMBER_PATH,
  deleteMemberAmount,
  markMemberNotPaid,
  markMemberPaid,
  setMemberAmount,
} from './memberAmounts'
import { lookupCommittee, match } from './collectionRouteUtils'
import { voluntaryContributionRoutes } from './voluntaryContributionRoutes'
import { collectionSettingsRoutes } from './collectionSettingsRoutes'
import { committeeSummaryRoutes } from './committeeSummaryRoutes'
import { readTransferForm, recordTransfer, TRANSFER_PATH } from './treasurerTransfers'
import { withRequestAccess } from './fundTransferApprovals'
import type {
  FundCollectionCommitteeDto,
  MarkMemberPayload,
  MemberAmountPayload,
  MonthlyContributionDetailDto,
} from '@/modules/finance/types/fundCollection.types'

const isBoundedMonth = (committee: FundCollectionCommitteeDto, month: string): boolean =>
  monthsInCommitteePeriod(committee, getMockToday()).includes(month)

const monthDetail = (
  committee: FundCollectionCommitteeDto,
  month: string,
): MonthlyContributionDetailDto => ({
  ...monthSummary(committee.id, month),
  committee,
  fundGroups: withRequestAccess(findMonthRecord(committee.id, month)?.fundGroups ?? []),
})

/** The month (path segment `fromEnd`) of a committee, or the `400`/`404` to return */
const lookupMonth = (committeeId: string | null | undefined, url: string, fromEnd: number) => {
  const lookup = lookupCommittee(committeeId)
  if ('error' in lookup) return lookup
  const month = pathSegment(url, fromEnd)
  if (!isBoundedMonth(lookup.committee, month)) return { error: apiError(404, 'Month not found.') }
  return { committee: lookup.committee, month }
}

const listMonths: MockRoute['handler'] = (url) => {
  const lookup = lookupCommittee(queryParam(url, 'committeeId'))
  if ('error' in lookup) return lookup.error
  const months = monthsInCommitteePeriod(lookup.committee, getMockToday())
  return jsonResponse(
    200,
    months.map((month) => monthSummary(lookup.committee.id, month)),
  )
}

const getMonth: MockRoute['handler'] = (url) => {
  const target = lookupMonth(queryParam(url, 'committeeId'), url, 0)
  if ('error' in target) return target.error
  return jsonResponse(200, monthDetail(target.committee, target.month))
}

/** Generated groups of a month that is writable, or the error to return */
const writableMonth = (committeeId: string | null | undefined, url: string, fromEnd = 4) => {
  const target = lookupMonth(committeeId, url, fromEnd)
  if ('error' in target) return target
  const { committee, month } = target
  if (!committee.isActive)
    return { error: jsonResponse(409, inactiveCommitteeError(committee.year)) }
  const record = findMonthRecord(committee.id, month)
  return record ? { groups: record.fundGroups } : { error: apiError(404, 'Month not found.') }
}

const putMonthAmount: MockRoute['handler'] = (url, _method, body) => {
  const payload = parseJsonBody<MemberAmountPayload>(body)
  const target = writableMonth(payload.committeeId, url)
  return 'error' in target ? target.error : setMemberAmount(target.groups, url, payload)
}

const markMonthPaid: MockRoute['handler'] = (url, _method, body) => {
  const payload = parseJsonBody<MarkMemberPayload>(body)
  const target = writableMonth(payload.committeeId, url, 5)
  return 'error' in target ? target.error : markMemberPaid(target.groups, url, payload)
}

const markMonthNotPaid: MockRoute['handler'] = (url, _method, body) => {
  const payload = parseJsonBody<MarkMemberPayload>(body)
  const target = writableMonth(payload.committeeId, url, 5)
  return 'error' in target ? target.error : markMemberNotPaid(target.groups, url, payload)
}

const deleteMonthAmount: MockRoute['handler'] = (url) => {
  const target = writableMonth(queryParam(url, 'committeeId'), url)
  return 'error' in target ? target.error : deleteMemberAmount(target.groups, url)
}

const postMonthTransfer: MockRoute['handler'] = (url, _method, body) => {
  const fields = readTransferForm(body)
  const target = writableMonth(fields.committeeId, url, 3)
  return 'error' in target ? target.error : recordTransfer(target.groups, url, fields)
}

const MONTHLY = '\\/monthly'

/** Finance › Fund Collection routes: month bounding, committee filtering and the 409 rule */
export const fundCollectionRoutes: MockRoute[] = [
  { pathMatcher: match('GET', `${MONTHLY}\\/?(?:\\?|$)`), handler: listMonths },
  {
    pathMatcher: match('POST', `${MONTHLY}\\/[^/?]+${TRANSFER_PATH}$`),
    handler: postMonthTransfer,
  },
  { pathMatcher: match('PUT', `${MONTHLY}\\/[^/?]+${MARK_PAID_PATH}$`), handler: markMonthPaid },
  {
    pathMatcher: match('PUT', `${MONTHLY}\\/[^/?]+${MARK_NOT_PAID_PATH}$`),
    handler: markMonthNotPaid,
  },
  { pathMatcher: match('PUT', `${MONTHLY}\\/[^/?]+${MEMBER_PATH}$`), handler: putMonthAmount },
  {
    pathMatcher: match('DELETE', `${MONTHLY}\\/[^/?]+${MEMBER_PATH}(?:\\?|$)`),
    handler: deleteMonthAmount,
  },
  { pathMatcher: match('GET', `${MONTHLY}\\/[^/?]+\\/?(?:\\?|$)`), handler: getMonth },
  ...voluntaryContributionRoutes,
  ...collectionSettingsRoutes,
  ...committeeSummaryRoutes,
]
