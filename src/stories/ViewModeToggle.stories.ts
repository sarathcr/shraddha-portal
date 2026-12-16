import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { ViewModeToggle } from '@/shared/components'

const meta: Meta<typeof ViewModeToggle> = {
  title: 'Shared/ViewModeToggle',
  component: ViewModeToggle,
  tags: ['autodocs'],
  argTypes: {
    modelValue: { control: 'radio', options: ['table', 'card'] },
  },
  render: (args) => ({
    components: { ViewModeToggle },
    setup: () => ({ mode: ref(args.modelValue) }),
    template: '<ViewModeToggle v-model="mode" />',
  }),
}

export default meta
type Story = StoryObj<typeof ViewModeToggle>

export const Table: Story = { args: { modelValue: 'table' } }

export const Card: Story = { args: { modelValue: 'card' } }
