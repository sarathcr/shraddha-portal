import type { MockHttpResponse } from './mockHttpResponse'
import { apiError, fieldError, fieldErrors, jsonResponse } from './mockRouteUtils'
import { TRANSFERRED_MESSAGE, mockTodayIso, refreshGroup } from './fixtures/fundCollection.fixture'
import { MOCK_TRANSFERRED_BY } from './fixtures/treasurerTransfer.fixture'
import type {
  FundGroupCollectionDto,
  MarkMemberPayload,
  MemberAmountPayload,
  MemberContributionDto,
} from '@/modules/finance/types/fundCollection.types'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Amount `>= 0` with at most 2 decimals, and a paid date that is not in the future */
export const validateMemberAmount = (payload: Partial<MemberAmountPayload>) => {
  const errors: Record<string, string[]> = {}
  const amount = Number(payload.amount)
  if (payload.amount === undefined || !(amount >= 0)) errors.amount = ['Amount must be 0 or more.']
  else if (!/^\d+(\.\d{1,2})?$/.test(String(payload.amount)))
    errors.amount = ['Amount can have at most 2 decimals.']
  const paidOn = String(payload.paidOn ?? '')
  if (!ISO_DATE.test(paidOn)) errors.paidOn = ['Paid date is required.']
  else if (paidOn > mockTodayIso()) errors.paidOn = ['Paid date cannot be in the future.']
  return Object.keys(errors).length ? fieldErrors(errors) : null
}

/** Member path of `…/fund-groups/{fundGroupId}/members/{memberId}` */
export const MEMBER_PATH = '\\/fund-groups\\/[^/?]+\\/members\\/[^/?]+\\/?'
/** `…/members/{memberId}/mark-paid` */
export const MARK_PAID_PATH = '\\/fund-groups\\/[^/?]+\\/members\\/[^/?]+\\/mark-paid\\/?'
/** `…/members/{memberId}/mark-not-paid` */
export const MARK_NOT_PAID_PATH = '\\/fund-groups\\/[^/?]+\\/members\\/[^/?]+\\/mark-not-paid\\/?'

export const parseMemberPath = (url: string) => {
  const match = url.split('?')[0]!.match(/\/fund-groups\/([^/]+)\/members\/([^/]+)/)
  return {
    fundGroupId: decodeURIComponent(match?.[1] ?? ''),
    memberId: decodeURIComponent(match?.[2] ?? ''),
  }
}

type MemberTarget =
  | { group: FundGroupCollectionDto; member: MemberContributionDto }
  | { error: MockHttpResponse }

/** The group and member of the URL, or the `404`/`409` (transferred groups are locked) */
const findMember = (groups: FundGroupCollectionDto[], url: string): MemberTarget => {
  const { fundGroupId, memberId } = parseMemberPath(url)
  const group = groups.find((item) => item.fundGroupId === fundGroupId)
  const member = group?.members.find((item) => item.memberId === memberId)
  if (!group || !member) return { error: apiError(404, 'Member not found in this collection.') }
  if (group.transfer) return { error: apiError(409, TRANSFERRED_MESSAGE) }
  return { group, member }
}

const NO_MARK = { markedPaidComment: null, markedPaidBy: null, markedPaidOn: null }

/** Records (or replaces) a member's paid amount; a mark is replaced by the amount */
export const setMemberAmount = (
  groups: FundGroupCollectionDto[],
  url: string,
  payload: Partial<MemberAmountPayload>,
): MockHttpResponse => {
  const invalid = validateMemberAmount(payload)
  if (invalid) return invalid
  const target = findMember(groups, url)
  if ('error' in target) return target.error
  Object.assign(target.member, {
    paidAmount: Number(payload.amount),
    paidOn: payload.paidOn ?? null,
    ...NO_MARK,
  })
  refreshGroup(target.group)
  return jsonResponse(200, target.member)
}

/** Marks a Pending member as paid (waived) or not paid, with a required comment (max 500) */
const markMember = (
  groups: FundGroupCollectionDto[],
  url: string,
  payload: Partial<MarkMemberPayload>,
  status: 'marked-paid' | 'marked-not-paid',
): MockHttpResponse => {
  const comment = String(payload.comment ?? '').trim()
  if (!comment) return fieldError('comment', 'Comment is required.')
  if (comment.length > 500) return fieldError('comment', 'Comment must be 500 characters or fewer.')
  const target = findMember(groups, url)
  if ('error' in target) return target.error
  if (target.member.status !== 'pending')
    return apiError(409, 'This member is already paid or marked.')
  Object.assign(target.member, {
    status,
    markedPaidComment: comment,
    markedPaidBy: MOCK_TRANSFERRED_BY,
    markedPaidOn: new Date().toISOString(),
  })
  refreshGroup(target.group)
  return jsonResponse(200, target.member)
}

/** Waives a Pending member with a required comment (max 500) */
export const markMemberPaid = (
  groups: FundGroupCollectionDto[],
  url: string,
  payload: Partial<MarkMemberPayload>,
) => markMember(groups, url, payload, 'marked-paid')

/** Records a Pending member as not paying, with a required comment (max 500) */
export const markMemberNotPaid = (
  groups: FundGroupCollectionDto[],
  url: string,
  payload: Partial<MarkMemberPayload>,
) => markMember(groups, url, payload, 'marked-not-paid')

/** Removes a member's recorded amount or mark; `404` when nothing is recorded */
export const deleteMemberAmount = (groups: FundGroupCollectionDto[], url: string) => {
  const target = findMember(groups, url)
  if ('error' in target) return target.error
  if (target.member.status === 'pending')
    return apiError(404, 'No amount or mark is recorded for this member.')
  Object.assign(target.member, { status: 'pending', paidAmount: null, paidOn: null, ...NO_MARK })
  refreshGroup(target.group)
  return jsonResponse(204, null)
}
