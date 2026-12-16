import type { Meta, StoryObj } from '@storybook/vue3'
import { AppMultiSelect } from '@/shared/components'

const meta: Meta<typeof AppMultiSelect> = {
  title: 'Shared/AppMultiSelect',
  component: AppMultiSelect,
  tags: ['autodocs'],
  argTypes: {
    placeholder: { control: 'text' },
    filter: { control: 'boolean' },
    disabled: { control: 'boolean' },
    maxSelectedLabels: { control: 'number' },
  },
}

export default meta
type Story = StoryObj<typeof AppMultiSelect>

const sampleModules = [
  { id: '1', name: 'User Management' },
  { id: '2', name: 'Committee Management' },
  { id: '3', name: 'Request & Approvals' },
  { id: '4', name: 'Role & Permissions' },
]

export const Default: Story = {
  args: {
    options: sampleModules,
    optionLabel: 'name',
    optionValue: 'id',
    placeholder: 'Select Modules',
    filter: true,
    maxSelectedLabels: 3,
  },
}

export const Preselected: Story = {
  args: {
    options: sampleModules,
    optionLabel: 'name',
    optionValue: 'id',
    modelValue: ['1', '3'],
    placeholder: 'Select Modules',
    filter: true,
  },
}
