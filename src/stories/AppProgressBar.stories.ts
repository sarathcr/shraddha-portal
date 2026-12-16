import type { Meta, StoryObj } from '@storybook/vue3'
import { AppProgressBar } from '@/shared/components'

const meta: Meta<typeof AppProgressBar> = {
  title: 'Shared/AppProgressBar',
  component: AppProgressBar,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'number' },
    showValue: { control: 'boolean' },
    mode: {
      control: 'select',
      options: ['determinate', 'indeterminate'],
    },
  },
}

export default meta
type Story = StoryObj<typeof AppProgressBar>

export const Progress50: Story = {
  args: {
    value: 50,
    showValue: true,
  },
}

export const Indeterminate: Story = {
  args: {
    mode: 'indeterminate',
  },
}
