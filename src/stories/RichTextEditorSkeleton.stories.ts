import type { Meta, StoryObj } from '@storybook/vue3'
import { RichTextEditorSkeleton } from '@/shared/components'

const meta: Meta<typeof RichTextEditorSkeleton> = {
  title: 'Shared/RichTextEditorSkeleton',
  component: RichTextEditorSkeleton,
  tags: ['autodocs'],
  argTypes: {
    hasLabel: { control: 'boolean' },
    labelWidth: { control: 'text' },
    height: { control: 'text' },
    hasToolbar: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof RichTextEditorSkeleton>

export const Default: Story = {
  args: {
    hasLabel: true,
    labelWidth: '140px',
    height: '240px',
    hasToolbar: true,
  },
}

export const WithoutLabel: Story = {
  args: {
    hasLabel: false,
    height: '200px',
    hasToolbar: true,
  },
}

export const WithoutToolbar: Story = {
  args: {
    hasLabel: true,
    height: '180px',
    hasToolbar: false,
  },
}

export const TallEditor: Story = {
  args: {
    hasLabel: true,
    labelWidth: '180px',
    height: '380px',
    hasToolbar: true,
  },
}
