import type { Meta, StoryObj } from '@storybook/vue3'
import AdvancedFilterSkeleton from '@/shared/components/skeletons/AdvancedFilterSkeleton.vue'

const meta: Meta<typeof AdvancedFilterSkeleton> = {
  title: 'Shared/AdvancedFilterSkeleton',
  component: AdvancedFilterSkeleton,
  tags: ['autodocs'],
  argTypes: {
    rows: { control: { type: 'number', min: 1, max: 10 } },
    footer: { control: 'boolean' },
  },
  decorators: [() => ({ template: '<div class="w-[400px] max-w-full p-4"><story /></div>' })],
}

export default meta
type Story = StoryObj<typeof AdvancedFilterSkeleton>

export const TwoRows: Story = { args: { rows: 2 } }

export const Default: Story = { args: { rows: 4 } }

export const SixRows: Story = { args: { rows: 6 } }

/** As shown inside AdvancedFilter, which keeps its own disabled footer */
export const WithoutFooter: Story = { args: { rows: 4, footer: false } }
