import type { Meta, StoryObj } from '@storybook/vue3'
import HistoryDrawer from '@/shared/components/HistoryDrawer.vue'
import type { HistoryEntry, HistorySubject } from '@/shared/types/history.types'

const roleSubject: HistorySubject = {
  kind: 'role',
  name: 'Manager',
  description: 'Manages team operations',
  status: true,
}

const userSubject: HistorySubject = {
  kind: 'user',
  name: 'Nisha Rao',
  meta: ['IN284'],
  roles: ['Manager', 'Normal User'],
}

const roleHistory: HistoryEntry[] = [
  {
    id: 'audit-2003',
    action: 'StatusChanged',
    user: 'Priya Nair',
    source: 'Manual',
    date: '2026-10-30T11:05:00Z',
    changes: [{ field: 'IsActive', oldValue: 'false', newValue: 'true' }],
  },
  {
    id: 'audit-2002',
    action: 'Updated',
    user: 'Priya Nair',
    source: 'Manual',
    date: '2026-10-28T09:45:00Z',
    changes: [
      { field: 'Description', oldValue: 'Team lead', newValue: 'Manages team operations' },
      {
        field: 'Permissions',
        oldValue: 'RolesAndAccess: [Read, Delete]',
        newValue: 'RolesAndAccess: [Read, Update]',
      },
    ],
  },
  {
    id: 'audit-2001',
    action: 'Created',
    user: 'Arun Menon',
    source: 'Manual',
    date: '2026-10-15T14:20:00Z',
    changes: [
      { field: 'RoleName', oldValue: null, newValue: 'Manager' },
      { field: 'Permissions', oldValue: null, newValue: 'Events: [Read, Create]' },
    ],
  },
]

const userHistory: HistoryEntry[] = [
  {
    id: 'audit-1002',
    action: 'Updated',
    user: 'Priya Nair',
    source: 'Manual',
    date: '2026-10-28T09:45:00Z',
    changes: [
      { field: 'Team', oldValue: 'Finance', newValue: 'Operations' },
      { field: 'Roles', oldValue: 'Normal User', newValue: 'Manager, Normal User' },
    ],
  },
  {
    id: 'audit-1001',
    action: 'Created',
    user: 'admin-2',
    source: 'CSV',
    date: '2026-10-15T14:20:00Z',
    description: 'Created user Nisha Rao',
    changes: [],
  },
]

const meta: Meta<typeof HistoryDrawer> = {
  title: 'Shared/HistoryDrawer',
  component: HistoryDrawer,
  tags: ['autodocs'],
  argTypes: {
    visible: { control: 'boolean' },
    loading: { control: 'boolean' },
    error: { control: 'text' },
    title: { control: 'text' },
    subject: { control: 'object' },
    historyData: { control: 'object' },
  },
  args: { visible: true, loading: false, error: null },
}

export default meta
type Story = StoryObj<typeof HistoryDrawer>

export const RoleHistory: Story = {
  args: { title: 'Role History', subject: roleSubject, historyData: roleHistory },
}

export const UserHistory: Story = {
  args: { title: 'User History', subject: userSubject, historyData: userHistory },
}

export const Loading: Story = {
  args: { title: 'Role History', subject: roleSubject, historyData: [], loading: true },
}

export const Empty: Story = {
  args: { title: 'Role History', subject: { ...roleSubject, status: false }, historyData: [] },
}

export const LoadError: Story = {
  args: {
    title: 'User History',
    subject: userSubject,
    historyData: [],
    error: 'Unable to load history. Please try again.',
  },
}
