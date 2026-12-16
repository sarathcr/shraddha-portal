import type { Meta, StoryObj } from '@storybook/vue3'
import { AppBadge, AppColumn, AppDataTable } from '@/shared/components'

const meta: Meta<typeof AppDataTable> = {
  title: 'Shared/AppDataTable',
  component: AppDataTable,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof AppDataTable>

const sampleRows = [
  { id: '1', name: 'John Doe', role: 'President', status: 'Active' },
  { id: '2', name: 'Jane Smith', role: 'HR Manager', status: 'Active' },
  { id: '3', name: 'Robert Johnson', role: 'Finance Officer', status: 'Inactive' },
]

export const Default: Story = {
  render: (args) => ({
    components: { AppDataTable, AppColumn, AppBadge },
    setup() {
      return { args, sampleRows }
    },
    template: `
      <AppDataTable v-bind="args" :value="sampleRows">
        <AppColumn field="name" header="Name" sortable />
        <AppColumn field="role" header="Role" sortable />
        <AppColumn field="status" header="Status">
          <template #body="{ data }">
            <AppBadge :value="data.status" :tone="data.status === 'Active' ? 'success' : 'neutral'" size="sm" />
          </template>
        </AppColumn>
      </AppDataTable>
    `,
  }),
  args: {
    paginator: true,
    rows: 5,
  },
}
