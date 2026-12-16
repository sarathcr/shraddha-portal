import type { Meta, StoryObj } from '@storybook/vue3'
import { AppSkeleton } from '@/shared/components'

const meta: Meta<typeof AppSkeleton> = {
  title: 'Shared/AppSkeleton',
  component: AppSkeleton,
  tags: ['autodocs'],
  argTypes: {
    shape: {
      control: 'select',
      options: ['rectangle', 'circle'],
    },
    width: { control: 'text' },
    height: { control: 'text' },
  },
}

export default meta
type Story = StoryObj<typeof AppSkeleton>

export const Rectangle: Story = {
  args: {
    width: '100%',
    height: '2rem',
  },
}

export const Circle: Story = {
  args: {
    shape: 'circle',
    size: '3rem',
  },
}

export const CardPlaceholder: Story = {
  render: (args) => ({
    components: { AppSkeleton },
    setup() {
      return { args }
    },
    template: `
      <div class="flex flex-col gap-2 p-4 border rounded-xl max-w-sm">
        <AppSkeleton shape="rectangle" height="8rem" class="w-full" />
        <AppSkeleton width="60%" height="1.5rem" />
        <AppSkeleton width="90%" height="1rem" />
        <AppSkeleton width="80%" height="1rem" />
      </div>
    `,
  }),
}
