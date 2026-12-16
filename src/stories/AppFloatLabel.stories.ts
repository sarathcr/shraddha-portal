import type { Meta, StoryObj } from '@storybook/vue3'
import { AppFloatLabel, AppInputText } from '@/shared/components'

const meta: Meta<typeof AppFloatLabel> = {
  title: 'Shared/AppFloatLabel',
  component: AppFloatLabel,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['on', 'in', 'over'],
    },
  },
}

export default meta
type Story = StoryObj<typeof AppFloatLabel>

export const Default: Story = {
  render: (args) => ({
    components: { AppFloatLabel, AppInputText },
    setup() {
      return { args }
    },
    template: `
      <div class="p-4 max-w-sm">
        <AppFloatLabel v-bind="args">
          <AppInputText id="username" class="w-full" />
          <label for="username">Username</label>
        </AppFloatLabel>
      </div>
    `,
  }),
  args: {
    variant: 'on',
  },
}
