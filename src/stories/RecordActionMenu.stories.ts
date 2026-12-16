import type { Meta, StoryObj } from '@storybook/vue3'
import { RecordActionMenu } from '@/shared/components'

const meta: Meta<typeof RecordActionMenu> = {
  title: 'Shared/RecordActionMenu',
  component: RecordActionMenu,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof RecordActionMenu>

const render: Story['render'] = (args) => ({
  components: { RecordActionMenu },
  setup: () => ({ args }),
  template: '<div class="flex justify-end p-6"><RecordActionMenu v-bind="args" /></div>',
})

export const AllActions: Story = {
  args: {
    title: 'Actions for Nisha Rao',
    canView: true,
    canUpdate: true,
    canViewHistory: true,
    canDelete: true,
  },
  render,
}

export const EditAndDeleteOnly: Story = {
  args: { title: 'Actions for Nisha Rao', canUpdate: true, canDelete: true },
  render,
}
