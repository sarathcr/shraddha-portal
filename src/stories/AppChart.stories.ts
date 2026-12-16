import type { Meta, StoryObj } from '@storybook/vue3'
import { AppChart } from '@/shared/components'

const meta: Meta<typeof AppChart> = {
  title: 'Shared/AppChart',
  component: AppChart,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['bar', 'line', 'pie', 'doughnut'],
    },
  },
}

export default meta
type Story = StoryObj<typeof AppChart>

const sampleData = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  datasets: [
    {
      label: 'Registrations',
      backgroundColor: '#3b82f6',
      data: [65, 59, 80, 81, 56, 55],
    },
  ],
}

const sampleOptions = {
  responsive: true,
  maintainAspectRatio: false,
}

export const BarChart: Story = {
  render: (args) => ({
    components: { AppChart },
    setup() {
      return { args }
    },
    template: `
      <div class="h-64 w-full">
        <AppChart v-bind="args" />
      </div>
    `,
  }),
  args: {
    type: 'bar',
    data: sampleData,
    options: sampleOptions,
  },
}
