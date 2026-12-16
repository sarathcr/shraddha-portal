import type { Meta, StoryObj } from '@storybook/vue3'
import { AccordionRow } from '@/shared/components'

const meta: Meta<typeof AccordionRow> = {
  title: 'Shared/AccordionRow',
  component: AccordionRow,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof AccordionRow>

const render: Story['render'] = (args) => ({
  components: { AccordionRow },
  setup: () => ({ args }),
  template: `
    <AccordionRow v-bind="args">
      <template #title><span class="font-semibold">Administrator</span></template>
      Details shown when the row is expanded.
    </AccordionRow>`,
})

const baseArgs = {
  panelId: 'story-panel',
  panelLabel: 'Administrator details',
  isActive: true,
}

export const Collapsed: Story = {
  args: { ...baseArgs, expanded: false, toggleLabel: 'Show details for Administrator' },
  render,
}

export const Expanded: Story = {
  args: { ...baseArgs, expanded: true, toggleLabel: 'Hide details for Administrator' },
  render,
}

export const WithStatus: Story = {
  args: {
    ...baseArgs,
    expanded: false,
    toggleLabel: 'Show collection for Annual Fund',
    status: { label: 'In progress', tone: 'warning' },
  },
  render,
}
