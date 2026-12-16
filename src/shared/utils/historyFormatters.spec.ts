import { describe, expect, it } from 'vitest'
import type { HistoryEntry, HistoryFieldChange } from '@/shared/types/history.types'
import { formatDate } from './dateUtils'
import {
  formatActionLabel,
  formatFieldLabel,
  formatFieldValue,
  formatHistoryChanges,
  formatHistoryHeadline,
  formatHistoryPerformer,
  formatSourceLabel,
  parsePermissions,
} from './historyFormatters'

const entry = (
  action: string,
  changes: HistoryFieldChange[],
  overrides: Partial<HistoryEntry> = {},
): HistoryEntry => ({
  id: 'audit-1',
  action,
  user: 'Priya Nair',
  source: 'Manual',
  changes,
  date: '2026-10-28T09:45:00Z',
  ...overrides,
})

const change = (field: string, oldValue: string | null, newValue: string | null) => ({
  field,
  oldValue,
  newValue,
})

describe('historyFormatters', () => {
  describe('labels', () => {
    it('maps known actions and splits unknown ones', () => {
      expect(formatActionLabel('StatusChanged')).toBe('Status changed')
      expect(formatActionLabel('Created')).toBe('Created')
      expect(formatActionLabel('PasswordReset')).toBe('Password reset')
    })

    it('maps known fields and splits unknown PascalCase names', () => {
      expect(formatFieldLabel('IsActive')).toBe('Status')
      expect(formatFieldLabel('RoleName')).toBe('Role name')
      expect(formatFieldLabel('EmployeeId')).toBe('Employee ID')
      expect(formatFieldLabel('Dob')).toBe('Date of birth')
      expect(formatFieldLabel('TeamId')).toBe('Team')
      expect(formatFieldLabel('PhoneNumber')).toBe('Phone number')
      expect(formatFieldLabel('SSOProvider')).toBe('SSO provider')
    })

    it('maps sources', () => {
      expect(formatSourceLabel('CSV')).toBe('CSV import')
      expect(formatSourceLabel('Manual')).toBe('Manual')
      expect(formatSourceLabel('Api')).toBe('Api')
    })
  })

  describe('formatFieldValue', () => {
    it('formats status, booleans, dates, and empty values', () => {
      expect(formatFieldValue('IsActive', 'true')).toBe('Active')
      expect(formatFieldValue('IsActive', 'False')).toBe('Inactive')
      expect(formatFieldValue('IsVerified', 'true')).toBe('Yes')
      expect(formatFieldValue('IsVerified', 'false')).toBe('No')
      expect(formatFieldValue('Dob', '1991-06-14')).toBe(formatDate('1991-06-14'))
      expect(formatFieldValue('Dob', '1991-06-14T00:00:00Z')).toBe(
        formatDate('1991-06-14T00:00:00Z'),
      )
      expect(formatFieldValue('Team', null)).toBe('None')
      expect(formatFieldValue('Team', ' ')).toBe('None')
      expect(formatFieldValue('Team', 'Finance')).toBe('Finance')
    })
  })

  describe('committee fields', () => {
    it('labels committee fields and formats dates', () => {
      expect(formatFieldLabel('StartDate')).toBe('Start date')
      expect(formatFieldLabel('CoreMembers')).toBe('Core members')
      expect(formatFieldValue('EndDate', '2027-03-31')).toBe(formatDate('2027-03-31'))
    })

    it('diffs member lists without splitting on commas inside parentheses', () => {
      const [item] = formatHistoryChanges(
        entry('Updated', [
          {
            field: 'CoreMembers',
            oldValue: 'Arun (President, Lead), Meera',
            newValue: 'Arun (President, Lead), Rahul',
          },
        ]),
      )
      expect(item).toEqual({
        kind: 'list',
        label: 'Core members',
        added: ['Rahul'],
        removed: ['Meera'],
      })
    })
  })

  describe('request type fields', () => {
    it('labels request type fields', () => {
      expect(formatFieldLabel('Code')).toBe('Code')
      expect(formatFieldLabel('RequiresEventLogistics')).toBe('Event type')
      expect(formatFieldLabel('DisplayOrder')).toBe('Display order')
    })

    it('renders event type as Scheduled/General and status as Active/Inactive', () => {
      expect(formatFieldValue('RequiresEventLogistics', 'true')).toBe('Scheduled')
      expect(formatFieldValue('RequiresEventLogistics', 'false')).toBe('General')
      expect(formatFieldValue('IsActive', 'false')).toBe('Inactive')
      expect(formatFieldValue('Description', null)).toBe('None')
    })

    it('keeps other booleans as Yes/No', () => {
      expect(formatFieldValue('SomeFlag', 'true')).toBe('Yes')
    })
  })

  describe('parsePermissions', () => {
    it('parses module permission lists', () => {
      expect(parsePermissions('RolesAndAccess: [Read, Update]; Events: []')).toEqual(
        new Map([
          ['RolesAndAccess', ['Read', 'Update']],
          ['Events', []],
        ]),
      )
      expect(parsePermissions(null)).toEqual(new Map())
    })

    it('returns null for unparseable values', () => {
      expect(parsePermissions('Read only')).toBeNull()
    })
  })

  describe('formatHistoryHeadline', () => {
    it('describes created events by source', () => {
      expect(formatHistoryHeadline(entry('Created', []))).toBe('Created')
      expect(formatHistoryHeadline(entry('Created', [], { source: 'CSV' }))).toBe(
        'Created via CSV import',
      )
    })

    it('lists the updated fields, up to three', () => {
      expect(formatHistoryHeadline(entry('Updated', []))).toBe('Updated')
      expect(formatHistoryHeadline(entry('Updated', [change('Roles', 'A', 'B')]))).toBe(
        'Updated roles',
      )
      expect(
        formatHistoryHeadline(
          entry('Updated', [change('Team', 'A', 'B'), change('Roles', 'A', 'B')]),
        ),
      ).toBe('Updated team and roles')
      expect(
        formatHistoryHeadline(
          entry('Updated', [
            change('EmployeeId', 'A', 'B'),
            change('Team', 'A', 'B'),
            change('TeamId', 'A', 'B'),
            change('Roles', 'A', 'B'),
          ]),
        ),
      ).toBe('Updated 4 fields')
      expect(
        formatHistoryHeadline(
          entry('Updated', [
            change('EmployeeId', 'A', 'B'),
            change('Dob', 'A', 'B'),
            change('Email', 'A', 'B'),
          ]),
        ),
      ).toBe('Updated employee ID, date of birth and email')
    })

    it('describes status changes and other actions', () => {
      expect(
        formatHistoryHeadline(entry('StatusChanged', [change('IsActive', 'true', 'false')])),
      ).toBe('Status changed to Inactive')
      expect(formatHistoryHeadline(entry('StatusChanged', []))).toBe('Status changed')
      expect(formatHistoryHeadline(entry('Deleted', []))).toBe('Deleted')
      expect(formatHistoryHeadline(entry('PasswordReset', []))).toBe('Password reset')
    })
  })

  it('formats the performer', () => {
    expect(formatHistoryPerformer(entry('Created', []))).toBe('by Priya Nair')
  })

  describe('formatHistoryChanges', () => {
    it('lists only initial values on created events', () => {
      expect(
        formatHistoryChanges(
          entry('Created', [
            change('Team', null, 'Finance'),
            change('Roles', null, 'Manager, Normal User'),
            change('Email', null, null),
            change('Permissions', null, 'RolesAndAccess: [Read]; Events: [Read, Create]'),
          ]),
        ),
      ).toEqual([
        { kind: 'value', label: 'Team', value: 'Finance' },
        { kind: 'value', label: 'Roles', value: 'Manager, Normal User' },
        {
          kind: 'permissions',
          label: 'Permissions',
          modules: [
            { module: 'Roles And Access', added: [], removed: [], granted: ['Read'] },
            { module: 'Events', added: [], removed: [], granted: ['Read', 'Create'] },
          ],
        },
      ])
    })

    it('lists only previous values on deleted events', () => {
      expect(
        formatHistoryChanges(
          entry('Deleted', [change('RoleName', 'Manager', null), change('Description', '', null)]),
        ),
      ).toEqual([{ kind: 'value', label: 'Role name', value: 'Manager' }])
    })

    it('shows before and after values for updates', () => {
      expect(
        formatHistoryChanges(
          entry('Updated', [
            change('Team', 'Finance', 'Operations'),
            change('Email', null, 'a@b.c'),
          ]),
        ),
      ).toEqual([
        { kind: 'change', label: 'Team', before: 'Finance', after: 'Operations' },
        { kind: 'change', label: 'Email', before: 'None', after: 'a@b.c' },
      ])
    })

    it('adds status flags for IsActive changes', () => {
      expect(
        formatHistoryChanges(entry('StatusChanged', [change('IsActive', 'true', 'false')])),
      ).toEqual([
        {
          kind: 'change',
          label: 'Status',
          before: 'Active',
          after: 'Inactive',
          status: { before: true, after: false },
        },
      ])
      expect(
        formatHistoryChanges(entry('StatusChanged', [change('IsActive', null, 'True')]))[0],
      ).toMatchObject({ status: { before: null, after: true } })
    })

    it('shows added and removed roles without unchanged ones', () => {
      expect(
        formatHistoryChanges(
          entry('Updated', [change('Roles', 'Manager, Normal User', 'Admin, Normal User')]),
        ),
      ).toEqual([{ kind: 'list', label: 'Roles', added: ['Admin'], removed: ['Manager'] }])
      expect(formatHistoryChanges(entry('Updated', [change('Roles', 'Manager', null)]))).toEqual([
        { kind: 'list', label: 'Roles', added: [], removed: ['Manager'] },
      ])
    })

    it('falls back to before and after when roles only change order', () => {
      expect(formatHistoryChanges(entry('Updated', [change('Roles', 'A, B', 'B, A')]))).toEqual([
        { kind: 'change', label: 'Roles', before: 'A, B', after: 'B, A' },
      ])
    })

    it('shows per-module permission changes', () => {
      expect(
        formatHistoryChanges(
          entry('Updated', [
            change(
              'Permissions',
              'RolesAndAccess: [Read, Delete]; Events: [Read]',
              'RolesAndAccess: [Read, Update]; Events: [Read]; EventTypes: [Read]',
            ),
          ]),
        ),
      ).toEqual([
        {
          kind: 'permissions',
          label: 'Permissions',
          modules: [
            { module: 'Roles And Access', added: ['Update'], removed: ['Delete'], granted: [] },
            { module: 'Event Types', added: ['Read'], removed: [], granted: [] },
          ],
        },
      ])
    })

    it('handles module display names and uppercase permission keys from the API', () => {
      expect(
        formatHistoryChanges(
          entry('Updated', [
            change(
              'Permissions',
              'Dashboard: [CREATE, READ]; Roles And Access: [READ]',
              'Roles And Access: [READ, UPDATE]',
            ),
          ]),
        ),
      ).toEqual([
        {
          kind: 'permissions',
          label: 'Permissions',
          modules: [
            { module: 'Dashboard', added: [], removed: ['Create', 'Read'], granted: [] },
            { module: 'Roles And Access', added: ['Update'], removed: [], granted: [] },
          ],
        },
      ])
    })

    it('falls back for unparseable or unchanged permissions', () => {
      expect(
        formatHistoryChanges(
          entry('Updated', [change('Permissions', 'Read Only', 'Read & Write')]),
        ),
      ).toEqual([
        { kind: 'change', label: 'Permissions', before: 'Read Only', after: 'Read & Write' },
      ])
      expect(
        formatHistoryChanges(
          entry('Updated', [change('Permissions', 'Events: [Read]', 'Events: [Read]')]),
        ),
      ).toEqual([
        { kind: 'change', label: 'Permissions', before: 'Events: [Read]', after: 'Events: [Read]' },
      ])
      expect(formatHistoryChanges(entry('Created', [change('Permissions', null, 'All')]))).toEqual([
        { kind: 'value', label: 'Permissions', value: 'All' },
      ])
    })

    it('returns no changes when the entry has none', () => {
      expect(formatHistoryChanges(entry('Updated', [], { changes: undefined }))).toEqual([])
    })

    it('formats event image changes by filename without preview sources', () => {
      expect(
        formatHistoryChanges(
          entry('Updated', [
            change('BannerImage', 'https://cdn.example.com/old-banner.jpg', 'new-banner.jpg'),
            change('GalleryImages', 'old-photo.jpg', 'new-photo.jpg'),
          ]),
        ),
      ).toEqual([
        {
          kind: 'change',
          label: 'Banner image',
          before: 'old-banner.jpg',
          after: 'new-banner.jpg',
          isImage: true,
        },
        {
          kind: 'change',
          label: 'Gallery images',
          before: 'old-photo.jpg',
          after: 'new-photo.jpg',
          isImage: true,
        },
      ])
    })
  })

  describe('approval workflow actions', () => {
    it.each([
      ['Submitted', 'Submitted'],
      ['Approved', 'Approved'],
      ['ConcernRaised', 'Concern raised'],
      ['ConcernResolved', 'Concern resolved'],
      ['Cancelled', 'Cancelled'],
      ['ApprovalRevoked', 'Approval revoked'],
      ['CancellationRequested', 'Cancellation requested'],
      ['CancellationApproved', 'Cancellation approved'],
      ['CancellationRejected', 'Cancellation rejected'],
    ])('labels %s as "%s" in the action label and headline', (action, label) => {
      expect(formatActionLabel(action)).toBe(label)
      expect(formatHistoryHeadline({ id: 1, action, user: 'A', date: '2026-01-01' })).toBe(label)
    })
  })
})
