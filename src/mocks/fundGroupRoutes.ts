import type { MockRoute } from './mockRegistry'
import {
  apiError,
  jsonResponse,
  fieldErrors,
  isMethod,
  parseJsonBody,
  pathSegment,
  matchesSearch,
  searchTerm,
} from './mockRouteUtils'
import {
  appendFundGroupHistory,
  findMockUser,
  fundCollectionUsersWithGroups,
  fundGroupDetail,
  mockFundGroupHistory,
  mockFundGroups,
} from './fixtures/fundGroup.fixture'
import { hasRecordedCollections } from './fixtures/voluntaryContribution.fixture'
import type { FundGroupDto, FundGroupFormPayload } from '@/modules/finance/types/fundGroup.types'

const notFound = () => apiError(404, 'Fund group not found.')
const reservedFinancePaths = new Set([
  'assigned',
  'approvals',
  'default-flow',
  'eligible-approvers',
  'pending',
  'request-types',
  'requests',
])

/** Same rules as the API: name required, max 100 and unique; members; coordinator among them */
const validate = (payload: Partial<FundGroupFormPayload>, id?: string) => {
  const errors: Record<string, string[]> = {}
  const name = String(payload.name ?? '').trim()
  const users = Array.isArray(payload.selectedUsers) ? payload.selectedUsers : []
  if (!name) errors.name = ['Name is required.']
  else if (name.length > 100) errors.name = ['Name must be at most 100 characters.']
  else if (mockFundGroups.some((g) => g.id !== id && g.name.toLowerCase() === name.toLowerCase()))
    errors.name = ['A fund group with this name already exists.']
  if (String(payload.description ?? '').length > 500)
    errors.description = ['Description must be at most 500 characters.']
  if (!users.length) errors.selectedUsers = ['Select at least one user.']
  else {
    const taken = assignedElsewhere(users, id)
    if (taken.length)
      errors.selectedUsers = [
        `${memberNames(taken)} already ${taken.length === 1 ? 'belongs' : 'belong'} to another fund group.`,
      ]
  }
  if (!payload.coordinatorId) errors.coordinatorId = ['Coordinator is required.']
  else if (!users.includes(payload.coordinatorId))
    errors.coordinatorId = ['Coordinator must be one of the selected users.']
  return Object.keys(errors).length ? fieldErrors(errors) : null
}

/** Selected users who already belong to a fund group other than `id` */
const assignedElsewhere = (users: string[], id?: string): string[] =>
  users.filter((userId) =>
    mockFundGroups.some((group) => group.id !== id && group.selectedUsers.includes(userId)),
  )

const toDto = (payload: Partial<FundGroupFormPayload>, id: string): FundGroupDto => ({
  id,
  name: String(payload.name ?? '').trim(),
  description: String(payload.description ?? '').trim(),
  selectedUsers: [...(payload.selectedUsers ?? [])],
  coordinatorId: String(payload.coordinatorId ?? ''),
})

const memberNames = (ids: string[]): string =>
  ids.map((userId) => findMockUser(userId)?.name ?? userId).join(', ')

/** Name, description, members and coordinator changes, for the history entry */
const changedFields = (before: FundGroupDto, after: FundGroupDto) =>
  [
    { fieldName: 'Name', previousValue: before.name, currentValue: after.name },
    {
      fieldName: 'Description',
      previousValue: before.description,
      currentValue: after.description,
    },
    {
      fieldName: 'Members',
      previousValue: memberNames(before.selectedUsers),
      currentValue: memberNames(after.selectedUsers),
    },
    {
      fieldName: 'Coordinator',
      previousValue: findMockUser(before.coordinatorId)?.name ?? null,
      currentValue: findMockUser(after.coordinatorId)?.name ?? null,
    },
  ].filter((change) => change.previousValue !== change.currentValue)

const getHistory: MockRoute['handler'] = (url) => {
  const id = pathSegment(url, 1)
  if (!mockFundGroups.some((group) => group.id === id)) return notFound()
  return jsonResponse(200, {
    succeeded: true,
    message: '',
    data: [...(mockFundGroupHistory[id] ?? [])].reverse(),
  })
}

const createGroup: MockRoute['handler'] = (_url, _method, body) => {
  const payload = parseJsonBody<FundGroupFormPayload>(body)
  const invalid = validate(payload)
  if (invalid) return invalid
  const created = toDto(payload, `fg-${Date.now()}`)
  mockFundGroups.push(created)
  appendFundGroupHistory(created.id, 'Created', `Created fund group ${created.name}`, [
    { fieldName: 'Name', previousValue: null, currentValue: created.name },
  ])
  return jsonResponse(201, created)
}

const updateGroup: MockRoute['handler'] = (url, _method, body) => {
  const id = pathSegment(url)
  const index = mockFundGroups.findIndex((group) => group.id === id)
  if (index < 0) return notFound()
  const payload = parseJsonBody<FundGroupFormPayload>(body)
  const invalid = validate(payload, id)
  if (invalid) return invalid
  const next = toDto(payload, id)
  const changes = changedFields(mockFundGroups[index]!, next)
  mockFundGroups[index] = next
  appendFundGroupHistory(id, 'Updated', `Updated fund group ${next.name}`, changes)
  return jsonResponse(200, next)
}

const deleteGroup: MockRoute['handler'] = (url) => {
  const index = mockFundGroups.findIndex((group) => group.id === pathSegment(url))
  if (index < 0) return notFound()
  if (hasRecordedCollections(mockFundGroups[index]!.id))
    return apiError(409, 'This fund group has recorded collections and cannot be deleted.')
  mockFundGroups.splice(index, 1)
  return jsonResponse(204, null)
}

/** Finance › Fund Group routes: global master data, no committee */
export const fundGroupRoutes: MockRoute[] = [
  {
    pathMatcher: (url, method) => isMethod(method, 'GET') && /\/users\/?(?:\?|$)/i.test(url),
    handler: () => jsonResponse(200, fundCollectionUsersWithGroups()),
  },
  {
    pathMatcher: (url, method) => isMethod(method, 'GET') && /^\/?(?:\?.*)?$/i.test(url),
    handler: (url) => {
      const search = searchTerm(url)
      if ('error' in search) return search.error
      return jsonResponse(
        200,
        mockFundGroups.filter((group) =>
          matchesSearch(search.term, [
            group.name,
            group.description,
            findMockUser(group.coordinatorId)?.name,
          ]),
        ),
      )
    },
  },
  {
    pathMatcher: (url, method) =>
      isMethod(method, 'GET') && /^\/[^/?]+\/history\/?(?:\?|$)/i.test(url),
    handler: getHistory,
  },
  {
    pathMatcher: (url, method) =>
      isMethod(method, 'GET') &&
      !reservedFinancePaths.has(pathSegment(url).toLowerCase()) &&
      /^\/[^/?]+\/?(?:\?|$)/i.test(url),
    handler: (url) => {
      const detail = fundGroupDetail(pathSegment(url))
      return detail ? jsonResponse(200, detail) : notFound()
    },
  },
  {
    pathMatcher: (url, method) => isMethod(method, 'POST') && /^\/?$/i.test(url),
    handler: createGroup,
  },
  {
    pathMatcher: (url, method) => isMethod(method, 'PUT') && /^\/[^/?]+\/?$/i.test(url),
    handler: updateGroup,
  },
  {
    pathMatcher: (url, method) => isMethod(method, 'DELETE') && /^\/[^/?]+\/?$/i.test(url),
    handler: deleteGroup,
  },
]
