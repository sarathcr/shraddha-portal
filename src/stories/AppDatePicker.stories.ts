import type { Meta, StoryObj } from '@storybook/vue3'
import { AppDatePicker } from '@/shared/components'

const meta: Meta<typeof AppDatePicker> = {
  title: 'Shared/AppDatePicker',
  component: AppDatePicker,
  tags: ['autodocs'],
  argTypes: {
    placeholder: { control: 'text' },
    showIcon: { control: 'boolean' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppDatePicker>

export const Default: Story = {
  args: {
    placeholder: 'Select a date',
    showIcon: true,
    iconDisplay: 'input',
    dateFormat: 'yy-mm-dd',
  },
}

export const Preselected: Story = {
  args: {
    modelValue: new Date(),
    showIcon: true,
    iconDisplay: 'input',
    dateFormat: 'yy-mm-dd',
  },
}

export const Disabled: Story = {
  args: {
    modelValue: new Date(),
    showIcon: true,
    disabled: true,
  },
}
