import type { Meta, StoryObj } from '@storybook/vue3'
import { AppCard, AppCardGrid } from '@/shared/components'
import { CARD_VIEWPORTS, entitySamples } from './fixtures/appCard.sample'

const meta: Meta<typeof AppCardGrid> = {
  title: 'Shared/AppCardGrid',
  component: AppCardGrid,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    viewport: { viewports: CARD_VIEWPORTS },
    docs: {
      description: {
        component:
          'Responsive `role="list"` grid for `AppCard`s: 1 column, 2 from 640px, 3 from 1024px, ' +
          'and 4 from 1536px when `maxColumns` is 4. Cards in a row share one height. While ' +
          '`loading`, it shows `skeletonCount` skeletons instead of the slot.',
      },
    },
  },
  argTypes: {
    maxColumns: { control: 'inline-radio', options: [2, 3, 4] },
    loading: { control: 'boolean' },
    skeletonCount: { control: 'number' },
    skeletonHasAvatar: { control: 'boolean' },
    skeletonMetaCount: { control: 'number' },
    skeletonHasFooter: { control: 'boolean' },
  },
  render: (args) => ({
    components: { AppCard, AppCardGrid },
    setup: () => ({ args, cards: Object.values(entitySamples) }),
    template: `
      <div class="p-4">
        <AppCardGrid v-bind="args">
          <AppCard v-for="card in cards" :key="card.title" v-bind="card" clickable />
        </AppCardGrid>
      </div>`,
  }),
}

export default meta
type Story = StoryObj<typeof AppCardGrid>

export const Default: Story = {}
export const TwoColumns: Story = { args: { maxColumns: 2 } }
export const FourColumns: Story = { args: { maxColumns: 4 } }
export const Loading: Story = { args: { loading: true, skeletonCount: 6 } }
export const Mobile: Story = { parameters: { viewport: { defaultViewport: 'mobile' } } }
export const Tablet: Story = { parameters: { viewport: { defaultViewport: 'tablet' } } }
