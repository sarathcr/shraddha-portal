import type { MockRoute } from './mockRegistry'
import {
  apiError,
  fieldErrors,
  jsonResponse,
  parseJsonBody,
  pathSegment,
  queryParam,
  matchesSearch,
  searchTerm,
} from './mockRouteUtils'
import { lookupCommittee, match } from './collectionRouteUtils'
import {
  MARK_NOT_PAID_PATH,
  MARK_PAID_PATH,
  MEMBER_PATH,
  deleteMemberAmount,
  markMemberNotPaid,
  markMemberPaid,
  setMemberAmount,
} from './memberAmounts'
import { readTransferForm, recordTransfer, TRANSFER_PATH } from './treasurerTransfers'
import { withRequestAccess } from './fundTransferApprovals'
import { findMockFinanceCommittee, inactiveCommitteeError } from './fixtures/fundCollection.fixture'
import {
  appendVoluntaryHistory,
  findVoluntaryRecord,
  hasRecordedAmounts,
  mockVoluntaryContributions,
  mockVoluntaryHistory,
  newVoluntaryRecord,
  toVoluntaryDto,
  type MockVoluntaryRecord,
} from './fixtures/voluntaryContribution.fixture'
import type {
  MarkMemberPayload,
  MemberAmountPayload,
  VoluntaryContributionPayload,
} from '@/modules/finance/types/fundCollection.types'

const notFound = () => apiError(404, 'Voluntary contribution not found.')

const validate = (
  payload: Partial<VoluntaryContributionPayload>,
  committeeId: string,
  id?: string,
) => {
  const name = String(payload.name ?? '').trim()
  const errors: Record<string, string[]> = {}
  if (!name) errors.name = ['Name is required.']
  else if (name.length > 100) errors.name = ['Name must be at most 100 characters.']
  else if (
    mockVoluntaryContributions.some(
      (item) =>
        item.id !== id &&
        item.committeeId === committeeId &&
        item.name.toLowerCase() === name.toLowerCase(),
    )
  )
    errors.name = ['A voluntary contribution with this name already exists in this committee.']
  if (String(payload.description ?? '').length > 500)
    errors.description = ['Description must be at most 500 characters.']
  return Object.keys(errors).length ? fieldErrors(errors) : null
}

/** The record with its committee when it is writable, or the `404`/`409` to return */
const writable = (url: string, fromEnd = 0) => {
  const record = findVoluntaryRecord(pathSegment(url, fromEnd))
  const committee = record && findMockFinanceCommittee(record.committeeId)
  if (!record || !committee) return { error: notFound() }
  if (!committee.isActive)
    return { error: jsonResponse(409, inactiveCommitteeError(committee.year)) }
  return { record }
}

const listVoluntary: MockRoute['handler'] = (url) => {
  const lookup = lookupCommittee(queryParam(url, 'committeeId'))
  if ('error' in lookup) return lookup.error
  const search = searchTerm(url)
  if ('error' in search) return search.error
  const items = mockVoluntaryContributions
    .filter((item) => item.committeeId === lookup.committee.id)
    .filter((item) => matchesSearch(search.term, [item.name, item.description]))
    .sort((a, b) => b.createdOn.localeCompare(a.createdOn))
  return jsonResponse(200, items.map(toVoluntaryDto))
}

const createVoluntary: MockRoute['handler'] = (_url, _method, body) => {
  const payload = parseJsonBody<VoluntaryContributionPayload>(body)
  const committee = payload.committeeId ? findMockFinanceCommittee(payload.committeeId) : undefined
  if (!committee) return fieldErrors({ committeeId: ['Committee does not exist.'] })
  if (!committee.isActive) return jsonResponse(409, inactiveCommitteeError(committee.year))
  const invalid = validate(payload, committee.id)
  if (invalid) return invalid
  const name = String(payload.name).trim()
  const record = newVoluntaryRecord(committee.id, name, String(payload.description ?? '').trim())
  mockVoluntaryContributions.push(record)
  appendVoluntaryHistory(record.id, 'Created', `Created voluntary contribution ${name}`, [
    { fieldName: 'Name', previousValue: null, currentValue: name },
  ])
  return jsonResponse(201, toVoluntaryDto(record))
}

const changedFields = (record: MockVoluntaryRecord, name: string, description: string) =>
  [
    { fieldName: 'Name', previousValue: record.name, currentValue: name },
    { fieldName: 'Description', previousValue: record.description, currentValue: description },
  ].filter((change) => change.previousValue !== change.currentValue)

const updateVoluntary: MockRoute['handler'] = (url, _method, body) => {
  const target = writable(url)
  if ('error' in target) return target.error
  const { record } = target
  const payload = parseJsonBody<VoluntaryContributionPayload>(body)
  const invalid = validate(payload, record.committeeId, record.id)
  if (invalid) return invalid
  const name = String(payload.name).trim()
  const description = String(payload.description ?? '').trim()
  appendVoluntaryHistory(
    record.id,
    'Updated',
    `Updated voluntary contribution ${name}`,
    changedFields(record, name, description),
  )
  Object.assign(record, { name, description })
  return jsonResponse(200, toVoluntaryDto(record))
}

const deleteVoluntary: MockRoute['handler'] = (url) => {
  const target = writable(url)
  if ('error' in target) return target.error
  if (hasRecordedAmounts(target.record))
    return apiError(409, 'Delete the recorded amounts before deleting this contribution.')
  mockVoluntaryContributions.splice(mockVoluntaryContributions.indexOf(target.record), 1)
  return jsonResponse(204, null)
}

const getVoluntary: MockRoute['handler'] = (url) => {
  const record = findVoluntaryRecord(pathSegment(url))
  const committee = record && findMockFinanceCommittee(record.committeeId)
  if (!record || !committee) return notFound()
  const fundGroups = withRequestAccess(record.fundGroups)
  return jsonResponse(200, { ...toVoluntaryDto(record), committee, fundGroups })
}

const getHistory: MockRoute['handler'] = (url) => {
  const id = pathSegment(url, 1)
  if (!findVoluntaryRecord(id)) return notFound()
  return jsonResponse(200, {
    succeeded: true,
    message: '',
    data: [...(mockVoluntaryHistory[id] ?? [])].reverse(),
  })
}

/** Amount writes append history, so the contribution's history shows collection changes */
const amountHistory = (
  record: MockVoluntaryRecord,
  url: string,
  action: string,
  amount: unknown,
) => {
  const member = url.split('/members/')[1]?.split(/[/?]/)[0] ?? ''
  appendVoluntaryHistory(
    record.id,
    'Updated',
    `${action} amount for member ${decodeURIComponent(member)}`,
    [{ fieldName: 'Amount', previousValue: null, currentValue: amount }],
  )
}

const putAmount: MockRoute['handler'] = (url, _method, body) => {
  const target = writable(url, 4)
  if ('error' in target) return target.error
  const payload = parseJsonBody<MemberAmountPayload>(body)
  const response = setMemberAmount(target.record.fundGroups, url, payload)
  if (response.status === 200) amountHistory(target.record, url, 'Recorded', payload.amount)
  return response
}

const markPaid: MockRoute['handler'] = (url, _method, body) => {
  const target = writable(url, 5)
  if ('error' in target) return target.error
  const payload = parseJsonBody<MarkMemberPayload>(body)
  const response = markMemberPaid(target.record.fundGroups, url, payload)
  if (response.status === 200) amountHistory(target.record, url, 'Marked as paid', payload.comment)
  return response
}

const markNotPaid: MockRoute['handler'] = (url, _method, body) => {
  const target = writable(url, 5)
  if ('error' in target) return target.error
  const payload = parseJsonBody<MarkMemberPayload>(body)
  const response = markMemberNotPaid(target.record.fundGroups, url, payload)
  if (response.status === 200)
    amountHistory(target.record, url, 'Marked as not paid', payload.comment)
  return response
}

const deleteAmount: MockRoute['handler'] = (url) => {
  const target = writable(url, 4)
  if ('error' in target) return target.error
  const response = deleteMemberAmount(target.record.fundGroups, url)
  if (response.status === 204) amountHistory(target.record, url, 'Removed', null)
  return response
}

const postTransfer: MockRoute['handler'] = (url, _method, body) => {
  const target = writable(url, 3)
  if ('error' in target) return target.error
  const fields = readTransferForm(body)
  const response = recordTransfer(target.record.fundGroups, url, fields)
  if (response.status === 201)
    appendVoluntaryHistory(
      target.record.id,
      'Updated',
      `Transferred to the treasurer for ${pathSegment(url, 1)}`,
      [{ fieldName: 'Transferred', previousValue: null, currentValue: Number(fields.amount) }],
    )
  return response
}

const VOLUNTARY = '\\/voluntary'
const ONE = `${VOLUNTARY}\\/[^/?]+`

/** Voluntary contributions: list, create, edit, delete, history and member amounts */
export const voluntaryContributionRoutes: MockRoute[] = [
  { pathMatcher: match('GET', `${VOLUNTARY}\\/?(?:\\?|$)`), handler: listVoluntary },
  { pathMatcher: match('POST', `${VOLUNTARY}\\/?$`), handler: createVoluntary },
  { pathMatcher: match('GET', `${ONE}\\/history\\/?(?:\\?|$)`), handler: getHistory },
  { pathMatcher: match('POST', `${ONE}${TRANSFER_PATH}$`), handler: postTransfer },
  { pathMatcher: match('PUT', `${ONE}${MARK_PAID_PATH}$`), handler: markPaid },
  { pathMatcher: match('PUT', `${ONE}${MARK_NOT_PAID_PATH}$`), handler: markNotPaid },
  { pathMatcher: match('PUT', `${ONE}${MEMBER_PATH}$`), handler: putAmount },
  { pathMatcher: match('DELETE', `${ONE}${MEMBER_PATH}(?:\\?|$)`), handler: deleteAmount },
  { pathMatcher: match('GET', `${ONE}\\/?(?:\\?|$)`), handler: getVoluntary },
  { pathMatcher: match('PUT', `${ONE}\\/?$`), handler: updateVoluntary },
  { pathMatcher: match('DELETE', `${ONE}\\/?(?:\\?|$)`), handler: deleteVoluntary },
]
