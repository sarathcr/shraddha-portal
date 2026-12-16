import type { Meta, StoryObj } from '@storybook/vue3'
import { AppCardSkeleton } from '@/shared/components'

const meta: Meta<typeof AppCardSkeleton> = {
  title: 'Shared/AppCardSkeleton',
  component: AppCardSkeleton,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Loading placeholder with the same outer size, padding and radius as `AppCard`. ' +
          '`AppCard` renders it when `loading` is set, and `AppCardGrid` renders several while loading.',
      },
    },
  },
  argTypes: {
    hasAvatar: { control: 'boolean', description: 'Avatar circle placeholder; default `true`.' },
    metaCount: { control: 'number', description: 'Meta placeholders; default `2`.' },
    hasFooter: { control: 'boolean', description: 'Footer button placeholder; default `false`.' },
  },
  render: (args) => ({
    components: { AppCardSkeleton },
    setup: () => ({ args }),
    template: '<div class="max-w-sm p-6"><AppCardSkeleton v-bind="args" /></div>',
  }),
}

export default meta
type Story = StoryObj<typeof AppCardSkeleton>

export const Default: Story = {}
export const WithoutAvatar: Story = { args: { hasAvatar: false, metaCount: 3 } }
export const WithFooter: Story = { args: { hasFooter: true } }
