import type { ActivityHistoryDto, FieldChangeDto } from '@/shared/types/history.types'
import type {
  FundCollectionUser,
  FundGroupDetailDto,
  FundGroupDto,
} from '@/modules/finance/types/fundGroup.types'

export const mockFundCollectionUsers: FundCollectionUser[] = [
  { id: 'u1', name: 'Aarav Mehta', email: 'aarav@shraddha.com', role: 'Treasurer' },
  { id: 'u2', name: 'Nisha Sharma', email: 'nisha@shraddha.com', role: 'Finance Lead' },
  { id: 'u3', name: 'Rohit Patel', email: 'rohit@shraddha.com', role: 'Member' },
  { id: 'u4', name: 'Asha Nair', email: 'asha@shraddha.com', role: 'Coordinator' },
  { id: 'u5', name: 'Ravi Kumar', email: 'ravi@shraddha.com', role: 'Member' },
  { id: 'u6', name: 'Meera Iyer', email: 'meera@shraddha.com', role: 'Member' },
  { id: 'u7', name: 'Kiran Das', email: 'kiran@shraddha.com', role: 'Member' },
  { id: 'u8', name: 'Divya Menon', email: 'divya@shraddha.com', role: 'Member' },
  { id: 'u9', name: 'Sameer Khan', email: 'sameer@shraddha.com', role: 'Member' },
]

const seedFundGroups = (): FundGroupDto[] => [
  {
    id: 'fg-1',
    name: 'Annual Fund',
    description: 'Primary annual contribution drive.',
    selectedUsers: ['u1', 'u3', 'u4'],
    coordinatorId: 'u4',
  },
  {
    id: 'fg-2',
    name: 'Emergency Relief',
    description: 'Support fund for urgent assistance requests.',
    selectedUsers: ['u2', 'u5'],
    coordinatorId: 'u2',
  },
  {
    id: 'fg-3',
    name: 'Youth Wing',
    description: '',
    selectedUsers: ['u6', 'u7'],
    coordinatorId: 'u6',
  },
]

/** In-memory fund groups for the session; restore with `resetMockFundGroups()` */
export const mockFundGroups: FundGroupDto[] = seedFundGroups()

/** History entries per fund group id, oldest first */
export const mockFundGroupHistory: Record<string, ActivityHistoryDto[]> = {}
let historySequence = 0

export const appendFundGroupHistory = (
  id: string,
  actionType: string,
  description: string,
  fieldChanges: FieldChangeDto[] = [],
  createdAt = new Date().toISOString(),
): void => {
  historySequence += 1
  ;(mockFundGroupHistory[id] ??= []).push({
    id: `fgh-${historySequence}`,
    module: 'Finance',
    feature: 'FundGroup',
    entityType: 'FundGroup',
    entityId: id,
    actionType,
    description,
    performedByUserId: 'user-1',
    performedByUserName: 'Arun Kumar',
    createdAt,
    actionSource: 'Manual',
    fieldChanges,
  })
}

const seedHistory = (): void => {
  Object.keys(mockFundGroupHistory).forEach((id) => delete mockFundGroupHistory[id])
  mockFundGroups.forEach((group, index) =>
    appendFundGroupHistory(
      group.id,
      'Created',
      `Created fund group ${group.name}`,
      [{ fieldName: 'Name', previousValue: null, currentValue: group.name }],
      `2026-0${index + 1}-10T09:00:00Z`,
    ),
  )
  appendFundGroupHistory(
    'fg-1',
    'Updated',
    'Added member Asha Nair',
    [
      {
        fieldName: 'Members',
        previousValue: 'Aarav Mehta, Rohit Patel',
        currentValue: 'Aarav Mehta, Rohit Patel, Asha Nair',
      },
    ],
    '2026-05-02T11:30:00Z',
  )
}

export const resetMockFundGroups = (): void => {
  mockFundGroups.splice(0, mockFundGroups.length, ...seedFundGroups())
  seedHistory()
}
seedHistory()

export const findMockUser = (id: string | null | undefined): FundCollectionUser | null =>
  mockFundCollectionUsers.find((user) => user.id === id) ?? null

/** `GET /fund-groups/{id}` response, or undefined when the group does not exist */
export const fundGroupDetail = (id: string): FundGroupDetailDto | undefined => {
  const group = mockFundGroups.find((item) => item.id === id)
  if (!group) return undefined
  return {
    ...group,
    members: group.selectedUsers
      .map((userId) => findMockUser(userId))
      .filter((user): user is FundCollectionUser => user !== null),
    coordinator: findMockUser(group.coordinatorId)!,
  }
}

/** The fund group a user belongs to, if any (a user belongs to at most one) */
export const fundGroupOfUser = (userId: string): FundGroupDto | undefined =>
  mockFundGroups.find((group) => group.selectedUsers.includes(userId))

/** `GET /fund-group/users` response: every user with the fund group they belong to */
export const fundCollectionUsersWithGroups = (): FundCollectionUser[] =>
  mockFundCollectionUsers.map((user) => ({
    ...user,
    fundGroupId: fundGroupOfUser(user.id)?.id ?? null,
  }))
