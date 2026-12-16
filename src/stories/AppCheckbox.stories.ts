import type { Meta, StoryObj } from '@storybook/vue3'
import { AppCheckbox } from '@/shared/components'

const meta: Meta<typeof AppCheckbox> = {
  title: 'Shared/AppCheckbox',
  component: AppCheckbox,
  tags: ['autodocs'],
  argTypes: {
    binary: { control: 'boolean' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppCheckbox>

export const Unchecked: Story = {
  args: {
    modelValue: false,
    binary: true,
  },
}

export const Checked: Story = {
  args: {
    modelValue: true,
    binary: true,
  },
}

export const Disabled: Story = {
  args: {
    modelValue: true,
    binary: true,
    disabled: true,
  },
}
