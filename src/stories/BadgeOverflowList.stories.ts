import type { Meta, StoryObj } from '@storybook/vue3'
import { BadgeOverflowList } from '@/shared/components'

const meta: Meta<typeof BadgeOverflowList> = {
  title: 'Shared/BadgeOverflowList',
  component: BadgeOverflowList,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The first item as a badge and a neutral `+N` chip: hovering lists every item in a ' +
          'tooltip, clicking opens a popover with them as badges. Used for user roles and a ' +
          "month's pending fund groups.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof BadgeOverflowList>

export const PendingGroups: Story = {
  args: {
    popoverId: 'story-pending-groups',
    noun: 'pending groups',
    listLabel: 'Pending groups in February 2026',
    items: [
      { key: 'fg-1', label: 'Annual Fund', tone: 'warning' },
      { key: 'fg-2', label: 'Emergency Relief', tone: 'warning' },
      { key: 'fg-3', label: 'Sports Fund', tone: 'warning' },
    ],
  },
}

export const Roles: Story = {
  args: {
    popoverId: 'story-roles',
    noun: 'roles',
    listLabel: 'Roles of Nisha Rao',
    items: [
      { key: 'admin', label: 'Administrator', tone: 'brand' },
      { key: 'finance', label: 'Finance Lead', tone: 'success' },
    ],
  },
}

export const SingleItem: Story = {
  args: {
    popoverId: 'story-single',
    noun: 'pending groups',
    listLabel: 'Pending groups',
    items: [{ key: 'fg-1', label: 'Annual Fund', tone: 'warning' }],
  },
}
