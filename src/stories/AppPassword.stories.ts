import type { Meta, StoryObj } from '@storybook/vue3'
import { AppPassword } from '@/shared/components'

const meta: Meta<typeof AppPassword> = {
  title: 'Shared/AppPassword',
  component: AppPassword,
  tags: ['autodocs'],
  argTypes: {
    feedback: { control: 'boolean' },
    toggleMask: { control: 'boolean' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppPassword>

export const Default: Story = {
  args: {
    placeholder: 'Enter password',
    toggleMask: true,
    feedback: false,
  },
}

export const WithFeedback: Story = {
  args: {
    placeholder: 'Create strong password',
    toggleMask: true,
    feedback: true,
  },
}

export const Disabled: Story = {
  args: {
    modelValue: 'secret123',
    disabled: true,
    toggleMask: true,
  },
}
