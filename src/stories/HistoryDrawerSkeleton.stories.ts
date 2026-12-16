import type { Meta, StoryObj } from '@storybook/vue3'
import HistoryDrawerSkeleton from '@/shared/components/skeletons/HistoryDrawerSkeleton.vue'

const meta: Meta<typeof HistoryDrawerSkeleton> = {
  title: 'Shared/HistoryDrawerSkeleton',
  component: HistoryDrawerSkeleton,
  tags: ['autodocs'],
  argTypes: {
    count: { control: { type: 'number', min: 1, max: 8 } },
  },
  decorators: [() => ({ template: '<div class="w-[400px] max-w-full p-4"><story /></div>' })],
}

export default meta
type Story = StoryObj<typeof HistoryDrawerSkeleton>

export const Default: Story = {
  args: { count: 3 },
}

export const SingleEvent: Story = {
  args: { count: 1 },
}
