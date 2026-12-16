import type { Meta, StoryObj } from '@storybook/vue3'
import { fn } from '@storybook/test'
import AdvancedFilterButton from '@/shared/components/AdvancedFilterButton.vue'
import { sampleFilterFields } from './fixtures/advancedFilter.sample'

const meta: Meta<typeof AdvancedFilterButton> = {
  title: 'Shared/AdvancedFilterButton',
  component: AdvancedFilterButton,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Table-toolbar trigger for `AdvancedFilter`. Pass the same `fields` and the **applied** values; the badge counts values that are not empty and differ from their default, and the accessible name reads "Filters, N active".',
      },
    },
  },
  argTypes: {
    fields: { control: 'object', description: 'Same configuration passed to `AdvancedFilter`.' },
    modelValue: { control: 'object', description: 'Applied values (not the drawer draft).' },
    label: { control: 'text', table: { defaultValue: { summary: 'Filters' } } },
    onClick: {
      description: '`(event: MouseEvent)` — open the drawer.',
      table: { category: 'events' },
    },
  },
  args: { fields: sampleFilterFields, onClick: fn() },
  decorators: [() => ({ template: '<div class="p-4"><story /></div>' })],
}

export default meta
type Story = StoryObj<typeof AdvancedFilterButton>

/** Every value is empty or at its default, so no badge is shown */
export const NoActiveFilters: Story = {
  args: { modelValue: { name: null, roles: [], type: 'all' } },
}

export const SomeActiveFilters: Story = {
  args: { modelValue: { status: 'active', roles: ['admin'], type: 'all' } },
}

export const ManyActiveFilters: Story = {
  args: {
    modelValue: {
      name: 'Asha',
      status: 'inactive',
      roles: ['admin', 'editor'],
      type: 'contractor',
      lastActive: new Date(2026, 10, 1),
      joinedOn: [new Date(2026, 0, 1), new Date(2026, 5, 30)],
    },
  },
}
