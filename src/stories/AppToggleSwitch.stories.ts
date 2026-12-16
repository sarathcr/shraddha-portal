import type { Meta, StoryObj } from '@storybook/vue3'
import { AppToggleSwitch } from '@/shared/components'

const meta: Meta<typeof AppToggleSwitch> = {
  title: 'Shared/AppToggleSwitch',
  component: AppToggleSwitch,
  tags: ['autodocs'],
  argTypes: {
    modelValue: { control: 'boolean' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppToggleSwitch>

export const Enabled: Story = {
  args: {
    modelValue: true,
  },
}

export const DisabledSwitch: Story = {
  args: {
    modelValue: false,
  },
}

export const DisabledState: Story = {
  args: {
    modelValue: true,
    disabled: true,
  },
}
