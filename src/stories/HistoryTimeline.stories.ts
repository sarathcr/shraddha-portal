import type { Meta, StoryObj } from '@storybook/vue3'
import { HistoryTimeline } from '@/shared/components'
import type { HistoryEntry } from '@/shared/types/history.types'

const approvalEntries: HistoryEntry[] = [
  {
    id: 6,
    action: 'ApprovalRevoked',
    user: 'Finance Controller',
    meta: 'Finance Clearance',
    description: '<p>Vendor quote expired; please <strong>resubmit</strong>.</p>',
    date: '2026-10-19T09:00:00Z',
  },
  {
    id: 5,
    action: 'Approved',
    user: 'Finance Controller',
    meta: 'Finance Clearance',
    description: '<p>Budget available.</p>',
    date: '2026-10-18T09:00:00Z',
  },
  {
    id: 4,
    action: 'ConcernResolved',
    user: 'Alex Morgan',
    meta: 'HR Review',
    description: '<p>Attached the <em>updated</em> headcount.</p>',
    date: '2026-10-17T09:00:00Z',
  },
  {
    id: 3,
    action: 'ConcernRaised',
    user: 'HR Manager',
    meta: 'HR Review',
    description: '<ul><li>Headcount missing</li><li>No cost centre</li></ul>',
    date: '2026-10-16T09:00:00Z',
  },
  {
    id: 2,
    action: 'Approved',
    user: 'Committee President',
    meta: 'Committee President',
    date: '2026-10-15T12:00:00Z',
  },
  {
    id: 1,
    action: 'Submitted',
    user: 'Alex Morgan',
    meta: 'Submission',
    description: '<p>Initial budget for the cultural fest.</p>',
    date: '2026-10-15T09:00:00Z',
  },
]

const meta: Meta<typeof HistoryTimeline> = {
  title: 'Shared/HistoryTimeline',
  component: HistoryTimeline,
  tags: ['autodocs'],
  argTypes: { richDescription: { control: 'boolean' } },
}

export default meta
type Story = StoryObj<typeof HistoryTimeline>

export const ApprovalHistory: Story = {
  args: { entries: approvalEntries, richDescription: true },
}

export const Cancelled: Story = {
  args: {
    richDescription: true,
    entries: [
      {
        id: 2,
        action: 'Cancelled',
        user: 'HR Manager',
        meta: 'HR Review',
        description: '<p>Event <strong>postponed</strong> to next quarter.</p>',
        date: '2026-10-16T09:00:00Z',
      },
      {
        id: 1,
        action: 'Submitted',
        user: 'Alex Morgan',
        meta: 'Submission',
        date: '2026-10-15T09:00:00Z',
      },
    ],
  },
}
