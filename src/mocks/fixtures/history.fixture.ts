import type { ApiResponse } from '@/shared/types'
import type { ActivityHistoryDto } from '@/shared/types/history.types'

export const MOCK_HISTORY_USER_ID = 'user-1001'
export const MOCK_HISTORY_ROLE_ID = 'role-manager'
export const MOCK_HISTORY_COMMITTEE_ID = 'committee-2026'
export const MOCK_HISTORY_REQUEST_TYPE_ID = '1'

const userEvent = (
  event: Omit<ActivityHistoryDto, 'module' | 'feature' | 'entityType' | 'entityId'>,
): ActivityHistoryDto => ({
  module: 'RolesAndAccess',
  feature: 'Users',
  entityType: 'User',
  entityId: MOCK_HISTORY_USER_ID,
  ...event,
})

const roleEvent = (
  event: Omit<ActivityHistoryDto, 'module' | 'feature' | 'entityType' | 'entityId'>,
): ActivityHistoryDto => ({
  module: 'RolesAndAccess',
  feature: 'Roles',
  entityType: 'Role',
  entityId: MOCK_HISTORY_ROLE_ID,
  ...event,
})

const committeeEvent = (
  event: Omit<ActivityHistoryDto, 'module' | 'feature' | 'entityType' | 'entityId'>,
): ActivityHistoryDto => ({
  module: 'Committee',
  feature: 'Committee',
  entityType: 'Committee',
  entityId: MOCK_HISTORY_COMMITTEE_ID,
  ...event,
})

const requestTypeEvent = (
  event: Omit<ActivityHistoryDto, 'module' | 'feature' | 'entityType' | 'entityId'>,
): ActivityHistoryDto => ({
  module: 'Approvals',
  feature: 'RequestTypes',
  entityType: 'RequestType',
  entityId: MOCK_HISTORY_REQUEST_TYPE_ID,
  ...event,
})

// Newest first, as returned by GET /authorization/users/{userId}/history
export const mockUserHistory: ActivityHistoryDto[] = [
  userEvent({
    id: 'audit-1004',
    actionType: 'StatusChanged',
    description: 'Changed status for Nisha Rao',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-30T11:05:00Z',
    actionSource: 'Manual',
    fieldChanges: [{ fieldName: 'IsActive', previousValue: 'false', currentValue: 'true' }],
  }),
  userEvent({
    id: 'audit-1003',
    actionType: 'Updated',
    description: 'Updated user Nisha Rao',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-28T09:45:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'Team', previousValue: 'Finance', currentValue: 'Operations' },
      { fieldName: 'Roles', previousValue: 'Manager', currentValue: 'Normal User' },
    ],
  }),
  userEvent({
    id: 'audit-1002',
    actionType: 'Created',
    description: 'Created user Nisha Rao',
    performedByUserId: 'admin-2',
    performedByUserName: 'admin-2',
    createdAt: '2026-10-15T14:20:00Z',
    actionSource: 'CSV',
    fieldChanges: [
      { fieldName: 'Name', previousValue: null, currentValue: 'Nisha Rao' },
      { fieldName: 'Team', previousValue: null, currentValue: 'Finance' },
      { fieldName: 'Roles', previousValue: null, currentValue: 'Manager' },
    ],
  }),
  userEvent({
    id: 'audit-1001',
    actionType: 'Created',
    description: 'Created user Nisha Rao',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-01T06:30:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'Name', previousValue: null, currentValue: 'Nisha Rao' },
      { fieldName: 'Roles', previousValue: null, currentValue: 'Manager, Normal User' },
    ],
  }),
]

// Newest first, as returned by GET /authorization/Roles/{roleId}/history
export const mockRoleHistory: ActivityHistoryDto[] = [
  roleEvent({
    id: 'audit-2003',
    actionType: 'StatusChanged',
    description: 'Changed status for role Manager',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-20T16:10:00Z',
    actionSource: 'Manual',
    fieldChanges: [{ fieldName: 'IsActive', previousValue: 'true', currentValue: 'false' }],
  }),
  roleEvent({
    id: 'audit-2002',
    actionType: 'Updated',
    description: 'Updated role Manager',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-12T10:00:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      {
        fieldName: 'Permissions',
        previousValue: 'RolesAndAccess: [Read]',
        currentValue: 'RolesAndAccess: [Read, Update]',
      },
    ],
  }),
  roleEvent({
    id: 'audit-2001',
    actionType: 'Created',
    description: 'Created role Manager',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-09-08T08:15:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'RoleName', previousValue: null, currentValue: 'Manager' },
      { fieldName: 'Permissions', previousValue: null, currentValue: 'RolesAndAccess: [Read]' },
    ],
  }),
]

// Newest first, as returned by GET /committee/{id}/history
export const mockCommitteeHistory: ActivityHistoryDto[] = [
  committeeEvent({
    id: 'audit-3003',
    actionType: 'StatusChanged',
    description: 'Changed status for committee 2026-2027',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-25T10:30:00Z',
    actionSource: 'Manual',
    fieldChanges: [{ fieldName: 'IsActive', previousValue: 'false', currentValue: 'true' }],
  }),
  committeeEvent({
    id: 'audit-3002',
    actionType: 'Updated',
    description: 'Updated committee 2026-2027',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-10T09:00:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'EndDate', previousValue: '2027-03-31', currentValue: '2027-04-30' },
      {
        fieldName: 'CoreMembers',
        previousValue: 'Arun Kumar (President), Meera Nair (Secretary)',
        currentValue: 'Arun Kumar (President), Rahul Menon (Treasurer)',
      },
    ],
  }),
  committeeEvent({
    id: 'audit-3001',
    actionType: 'Created',
    description: 'Created committee 2026-2027',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-09-15T08:00:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'Year', previousValue: null, currentValue: '2026-2027' },
      { fieldName: 'StartDate', previousValue: null, currentValue: '2026-04-01' },
      { fieldName: 'EndDate', previousValue: null, currentValue: '2027-03-31' },
      {
        fieldName: 'CoreMembers',
        previousValue: null,
        currentValue: 'Arun Kumar (President), Meera Nair (Secretary)',
      },
    ],
  }),
]

// Newest first, as expected from GET /authorization/approvals/request-types/{id}/history
export const mockRequestTypeHistory: ActivityHistoryDto[] = [
  requestTypeEvent({
    id: 'audit-4004',
    actionType: 'Updated',
    description: 'Updated request type Event Booking',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-11-18T10:20:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'RequiresEventLogistics', previousValue: 'false', currentValue: 'true' },
    ],
  }),
  requestTypeEvent({
    id: 'audit-4003',
    actionType: 'StatusChanged',
    description: 'Changed status for request type Event Booking',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-11-12T14:05:00Z',
    actionSource: 'Manual',
    fieldChanges: [{ fieldName: 'IsActive', previousValue: 'false', currentValue: 'true' }],
  }),
  requestTypeEvent({
    id: 'audit-4002',
    actionType: 'Updated',
    description: 'Updated request type Event Booking',
    performedByUserId: 'admin-2',
    performedByUserName: 'Arun Kumar',
    createdAt: '2026-11-05T09:40:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'Name', previousValue: 'Booking', currentValue: 'Event Booking' },
      { fieldName: 'Description', previousValue: 'Venue booking', currentValue: null },
    ],
  }),
  requestTypeEvent({
    id: 'audit-4001',
    actionType: 'Created',
    description: 'Created request type Booking',
    performedByUserId: 'admin-1',
    performedByUserName: 'Priya Nair',
    createdAt: '2026-10-20T08:15:00Z',
    actionSource: 'Manual',
    fieldChanges: [
      { fieldName: 'Name', previousValue: null, currentValue: 'Booking' },
      { fieldName: 'Description', previousValue: null, currentValue: 'Venue booking' },
      { fieldName: 'RequiresEventLogistics', previousValue: null, currentValue: 'false' },
      { fieldName: 'IsActive', previousValue: null, currentValue: 'true' },
    ],
  }),
]

export const mockUserHistoryResponse: ApiResponse<ActivityHistoryDto[]> = {
  succeeded: true,
  data: mockUserHistory,
}

export const mockRoleHistoryResponse: ApiResponse<ActivityHistoryDto[]> = {
  succeeded: true,
  data: mockRoleHistory,
}

export const mockCommitteeHistoryResponse: ApiResponse<ActivityHistoryDto[]> = {
  succeeded: true,
  data: mockCommitteeHistory,
}

export const mockRequestTypeHistoryResponse: ApiResponse<ActivityHistoryDto[]> = {
  succeeded: true,
  data: mockRequestTypeHistory,
}

export const mockEmptyHistoryResponse: ApiResponse<ActivityHistoryDto[]> = {
  succeeded: true,
  data: [],
}
