import type { Meta, StoryObj } from '@storybook/vue3'
import { PermissionModuleCard } from '@/shared/components'

const meta: Meta<typeof PermissionModuleCard> = {
  title: 'Shared/PermissionModuleCard',
  component: PermissionModuleCard,
  tags: ['autodocs'],
  argTypes: {
    moduleId: { control: 'text' },
    title: { control: 'text' },
    permissions: { control: 'object' },
    modelValue: { control: 'object' },
    disabled: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof PermissionModuleCard>

export const Default: Story = {
  args: {
    moduleId: 'dashboard',
    title: 'Dashboard',
    permissions: ['read', 'create', 'update', 'delete'],
    modelValue: ['read', 'create', 'update', 'delete'],
    disabled: false,
  },
}

export const ReadOnly: Story = {
  args: {
    moduleId: 'dashboard-read-only',
    title: 'Dashboard',
    permissions: ['read', 'create', 'update', 'delete'],
    modelValue: ['read'],
    disabled: true,
  },
}
