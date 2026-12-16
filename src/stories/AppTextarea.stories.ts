import type { Meta, StoryObj } from '@storybook/vue3'
import { AppTextarea } from '@/shared/components'

const meta: Meta<typeof AppTextarea> = {
  title: 'Shared/AppTextarea',
  component: AppTextarea,
  tags: ['autodocs'],
  argTypes: {
    placeholder: { control: 'text' },
    rows: { control: 'number' },
    autoResize: { control: 'boolean' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppTextarea>

export const Default: Story = {
  args: {
    placeholder: 'Enter remarks or description...',
    rows: 4,
  },
}

export const AutoResize: Story = {
  args: {
    placeholder: 'Type and watch height grow...',
    rows: 3,
    autoResize: true,
  },
}

export const Disabled: Story = {
  args: {
    modelValue: 'Immutable text content',
    disabled: true,
    rows: 3,
  },
}
