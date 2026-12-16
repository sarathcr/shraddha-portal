import type { MockRoute } from './mockRegistry'
import { apiError, fieldError, jsonResponse, parseJsonBody, queryParam } from './mockRouteUtils'
import { lookupCommittee, match } from './collectionRouteUtils'
import {
  collectionSettingsFor,
  isUpcomingCommittee,
  mockCollectionSettings,
} from './fixtures/collectionSettings.fixture'
import type { CollectionSettingsPayload } from '@/modules/finance/types/fundCollection.types'

const getSettings: MockRoute['handler'] = (url) => {
  const lookup = lookupCommittee(queryParam(url, 'committeeId'))
  return 'error' in lookup
    ? lookup.error
    : jsonResponse(200, collectionSettingsFor(lookup.committee.id))
}

const amountError = (value: unknown): string | null => {
  if (!(Number(value) > 0)) return 'Amount must be greater than 0.'
  return /^\d+(\.\d{1,2})?$/.test(String(value)) ? null : 'Amount can have at most 2 decimals.'
}

const saveSettings: MockRoute['handler'] = (_url, _method, body) => {
  const payload = parseJsonBody<CollectionSettingsPayload>(body)
  const lookup = lookupCommittee(payload.committeeId)
  if ('error' in lookup) return lookup.error
  const { committee } = lookup
  if (!isUpcomingCommittee(committee.id))
    return apiError(
      409,
      `The monthly collection amount can only be set before committee ${committee.year} starts.`,
    )
  const invalid = amountError(payload.monthlyAmountPerMember)
  if (invalid) return fieldError('monthlyAmountPerMember', invalid)
  mockCollectionSettings[committee.id] = {
    committeeId: committee.id,
    monthlyAmountPerMember: Number(payload.monthlyAmountPerMember),
    updatedOn: new Date().toISOString(),
    updatedByName: 'Arun Kumar',
  }
  return jsonResponse(200, collectionSettingsFor(committee.id))
}

const SETTINGS = '\\/settings\\/?'

/** Settings › General: the monthly collection amount per member, per committee */
export const collectionSettingsRoutes: MockRoute[] = [
  { pathMatcher: match('GET', `${SETTINGS}(?:\\?|$)`), handler: getSettings },
  { pathMatcher: match('PUT', `${SETTINGS}$`), handler: saveSettings },
]
