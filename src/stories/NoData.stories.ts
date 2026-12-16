import type { Meta, StoryObj } from '@storybook/vue3'
import NoData from '@/shared/components/NoData.vue'
import AppButton from '@/shared/components/AppButton.vue'

const meta: Meta<typeof NoData> = {
  title: 'Shared/NoData',
  component: NoData,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['empty', 'no-results'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    title: { control: 'text' },
    icon: { control: 'text' },
    bordered: { control: 'boolean' },
  },
  decorators: [() => ({ template: '<div class="max-w-xl bg-neutral-surface"><story /></div>' })],
}

export default meta
type Story = StoryObj<typeof NoData>

export const Empty: Story = {
  args: { variant: 'empty' },
}

export const NoResults: Story = {
  args: { variant: 'no-results' },
}

export const CustomContent: Story = {
  args: {
    icon: 'pi pi-shield',
    title: 'No roles found',
  },
}

export const Bordered: Story = {
  args: {
    bordered: true,
    icon: 'pi pi-history',
    title: 'No history yet',
  },
}

export const Small: Story = {
  args: {
    size: 'sm',
    icon: 'pi pi-user-plus',
    title: 'No members added',
  },
}

export const WithAction: Story = {
  args: {
    icon: 'pi pi-users',
    title: 'No users yet',
  },
  render: (args) => ({
    components: { NoData, AppButton },
    setup: () => ({ args }),
    template: `
      <NoData v-bind="args">
        <template #action>
          <AppButton label="New User" icon="pi pi-plus" variant="primary" />
        </template>
      </NoData>
    `,
  }),
}
