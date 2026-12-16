import type { Meta, StoryObj } from '@storybook/vue3'
import { AppInputText } from '@/shared/components'

const meta: Meta<typeof AppInputText> = {
  title: 'Shared/AppInputText',
  component: AppInputText,
  tags: ['autodocs'],
  argTypes: {
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
    size: {
      control: 'select',
      options: ['small', 'large'],
    },
  },
}

export default meta
type Story = StoryObj<typeof AppInputText>

export const Default: Story = {
  args: {
    placeholder: 'Enter text here...',
    modelValue: '',
  },
}

export const WithValue: Story = {
  args: {
    placeholder: 'Enter title',
    modelValue: 'Q4 Budget Request',
  },
}

export const Invalid: Story = {
  args: {
    placeholder: 'Enter required title',
    modelValue: '',
    invalid: true,
  },
}

export const Disabled: Story = {
  args: {
    placeholder: 'Disabled input',
    modelValue: 'Read-only content',
    disabled: true,
  },
}
