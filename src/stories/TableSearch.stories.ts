import type { Meta, StoryObj } from '@storybook/vue3'
import { TableSearch } from '@/shared/components'

const meta: Meta<typeof TableSearch> = {
  title: 'Shared/TableSearch',
  component: TableSearch,
  tags: ['autodocs'],
  argTypes: {
    modelValue: { control: 'text' },
    placeholder: { control: 'text' },
    buttonLabel: { control: 'text' },
  },
}

export default meta
type Story = StoryObj<typeof TableSearch>

export const Default: Story = {
  args: {
    modelValue: '',
    inputId: 'table-search-story',
    placeholder: 'Search records',
    buttonLabel: 'Search',
  },
}
