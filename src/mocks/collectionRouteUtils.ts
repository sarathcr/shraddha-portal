import type { MockHttpResponse } from './mockHttpResponse'
import { apiError, fieldError, isMethod } from './mockRouteUtils'
import { findMockFinanceCommittee } from './fixtures/fundCollection.fixture'
import type { FundCollectionCommitteeDto } from '@/modules/finance/types/fundCollection.types'

type CommitteeLookup = { committee: FundCollectionCommitteeDto } | { error: MockHttpResponse }

/** `400` without an id, `404` for an unknown committee */
export const lookupCommittee = (committeeId: string | null | undefined): CommitteeLookup => {
  if (!committeeId) return { error: fieldError('committeeId', 'committeeId is required.') }
  const committee = findMockFinanceCommittee(committeeId)
  return committee ? { committee } : { error: apiError(404, 'Committee not found.') }
}

/** Route matcher for a method and a case-insensitive path pattern */
export const match = (method: string, pattern: string) => (url: string, requestMethod?: string) =>
  isMethod(requestMethod, method) && new RegExp(pattern, 'i').test(url)
