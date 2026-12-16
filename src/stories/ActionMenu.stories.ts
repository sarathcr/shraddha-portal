import type { Meta, StoryObj } from '@storybook/vue3'
import { ActionMenu } from '@/shared/components'

const meta: Meta<typeof ActionMenu> = {
  title: 'Shared/ActionMenu',
  component: ActionMenu,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof ActionMenu>

export const RowActions: Story = {
  args: {
    title: 'Actions for Nisha Rao',
    items: [
      { label: 'Edit User', icon: 'pi pi-pencil' },
      { label: 'View History', icon: 'pi pi-history' },
      { label: 'Delete User', icon: 'pi pi-trash' },
    ],
  },
  render: (args) => ({
    components: { ActionMenu },
    setup: () => ({ args }),
    template: '<div class="flex justify-end p-6"><ActionMenu v-bind="args" /></div>',
  }),
}
