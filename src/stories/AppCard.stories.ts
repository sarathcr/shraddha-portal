import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, fn, userEvent, waitFor, within } from '@storybook/test'
import {
  AppButton,
  AppCard,
  AppCardGrid,
  RecordActionMenu,
  type AppCardModel,
} from '@/shared/components'
import {
  CARD_VIEWPORTS,
  entitySamples,
  financeSamples,
  longContentSample,
} from './fixtures/appCard.sample'

const DOCS = `
Shared card for one record in a card layout. Pages map their DTO to an \`AppCardModel\`
(\`title\`, \`subtitle\`, \`description\`, \`status\`, \`meta\`, \`avatar\`) and bind it with
\`v-bind\`; anything page-specific goes in a slot. The card never navigates: it emits \`click\`.

### Slots

| Slot | Use |
| --- | --- |
| \`actions\` | Header controls, usually \`RecordActionMenu\`. Never activates the card. |
| \`default\` | Page-specific content between the description and the meta row. |
| \`footer\` | Footer controls such as a \`Review\` button. Never activates the card. |
| \`avatar\` | Replaces the avatar circle content, e.g. a photo. |
| \`header\` | Full-width media above the card body, e.g. an event image. |
| \`title\` / \`subtitle\` | Replace the matching text props when richer markup is needed. |
| \`content\` | Same as \`default\`. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| \`click\` | \`MouseEvent \\| KeyboardEvent\` | Once per click, Enter or Space on a \`clickable\` card. |

### Behaviour

- Title clamps to 2 lines, subtitle to 1, description to 2; the full title is in the \`title\` attribute.
- A \`clickable\` card renders one \`<button>\` that covers the card; actions and footer sit above it.
- \`loading\` renders \`AppCardSkeleton\` with the same outer geometry.
- Put cards in \`AppCardGrid\` for 1 / 2 / 3 (optionally 4) responsive columns of equal height.
`

// Typed from the model rather than `typeof AppCard`: Storybook merges props with slots, and the
// `avatar` prop shares its name with the `avatar` slot
type AppCardArgs = AppCardModel & {
  clickable?: boolean
  ariaLabel?: string
  loading?: boolean
  testIdPrefix?: string
  onClick?: (event: MouseEvent | KeyboardEvent) => void
}

const meta: Meta<AppCardArgs> = {
  title: 'Shared/AppCard',
  component: AppCard,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DOCS } } },
  argTypes: {
    title: { control: 'text', description: 'Required. Clamped to 2 lines.' },
    subtitle: { control: 'text', description: 'Clamped to 1 line.' },
    description: { control: 'text', description: 'Plain text; HTML is not rendered.' },
    emptyDescription: { control: 'text', description: 'Muted fallback for an empty description.' },
    avatar: {
      control: 'object',
      description: '`{ kind, icon, initials, tone }`, or `false` to hide the avatar.',
    },
    status: { control: 'object', description: '`{ label, tone }` shown as an `AppBadge`.' },
    meta: { control: 'object', description: '`{ key, icon, label, value, emphasis }[]`' },
    clickable: { control: 'boolean', description: 'Adds the stretched card button.' },
    ariaLabel: { control: 'text', description: 'Button name; default `Open <title>`.' },
    loading: { control: 'boolean', description: 'Renders the skeleton.' },
    testIdPrefix: { control: 'text', description: 'Prefix of the inner `data-testid`s.' },
    onClick: { action: 'click', table: { category: 'events' } },
  },
  args: { onClick: fn() },
}

export default meta
type Story = StoryObj<AppCardArgs>

const render: Story['render'] = (args) => ({
  components: { AppCard },
  setup: () => ({ args }),
  template: '<div class="max-w-sm p-6"><AppCard v-bind="args" /></div>',
})

const withSlots =
  (slots: { actions?: boolean; footer?: boolean }): Story['render'] =>
  (args) => ({
    components: { AppButton, AppCard, RecordActionMenu },
    setup: () => ({ args, onMenu: fn(), onReview: fn() }),
    template: `
      <div class="max-w-sm p-6"><AppCard v-bind="args">
        ${
          slots.actions
            ? `<template #actions>
                <RecordActionMenu :title="'Actions for ' + args.title" can-view can-update can-delete
                  @view="onMenu('view')" @edit="onMenu('edit')" @delete="onMenu('delete')" />
              </template>`
            : ''
        }
        ${
          slots.footer
            ? `<template #footer>
                <AppButton label="Review" size="small" variant="primary" @click="onReview" />
              </template>`
            : ''
        }
      </AppCard></div>`,
  })

const kindStory = (sample: AppCardModel): Story => ({ args: { ...sample }, render })

// Entity kinds
export const User = kindStory(entitySamples.user)
export const Role = kindStory(entitySamples.role)
export const Request = kindStory(entitySamples.request)
export const Approval = kindStory(entitySamples.approval)
export const Committee = kindStory(entitySamples.committee)
export const Event = kindStory(entitySamples.event)
export const Module = kindStory(entitySamples.module)

// Finance cards (Fund Group and Fund Collection listings)
export const FinanceFundGroup = kindStory(financeSamples.fundGroup)
export const FinanceMonth = kindStory({ ...financeSamples.month })
export const FinanceVoluntaryContribution = kindStory(financeSamples.voluntary)

// Avatar variants
export const InitialsAvatar: Story = {
  args: { ...entitySamples.user, avatar: { kind: 'user', initials: 'NR', tone: 'success' } },
  render,
}
export const CustomIconAvatar: Story = {
  args: { ...entitySamples.module, avatar: { icon: 'pi pi-star', tone: 'warning' } },
  render,
}
export const HiddenAvatar: Story = { args: { ...entitySamples.request, avatar: false }, render }

// Status tones
export const StatusTones: Story = {
  render: () => ({
    components: { AppCard },
    setup: () => ({
      tones: ['brand', 'success', 'warning', 'danger', 'neutral', 'inverse'] as const,
    }),
    template: `
      <div class="flex max-w-sm flex-col gap-shr-md p-6">
        <AppCard v-for="tone in tones" :key="tone" :title="tone + ' tone'"
          :status="{ label: tone, tone }" :avatar="{ kind: 'request', tone }" />
      </div>`,
  }),
}

// Slots
export const WithActionMenu: Story = {
  args: { ...entitySamples.request },
  render: withSlots({ actions: true }),
}
export const WithFooterAction: Story = {
  args: { ...entitySamples.approval },
  render: withSlots({ footer: true }),
}
export const WithActionsAndFooter: Story = {
  args: { ...entitySamples.approval, clickable: true },
  render: withSlots({ actions: true, footer: true }),
}

export const TitleOnly: Story = { args: { title: 'Untitled record' }, render }

export const LongContent: Story = { args: { ...longContentSample, clickable: true }, render }

export const Static: Story = { args: { ...entitySamples.committee }, render }

/** One body click emits `click` once; choosing a menu item emits none. */
export const ClickableWithMenu: Story = {
  args: { ...entitySamples.request, clickable: true },
  render: withSlots({ actions: true }),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: `Open ${args.title}` }))
    await expect(args.onClick).toHaveBeenCalledTimes(1)

    await userEvent.click(canvas.getByRole('button', { name: `Actions for ${args.title}` }))
    const body = within(canvasElement.ownerDocument.body)
    const view = await waitFor(() => body.getByRole('menuitem', { name: /View/ }))
    await userEvent.click(view)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

export const Loading: Story = { args: { ...entitySamples.request, loading: true }, render }

const gridRender: Story['render'] = () => ({
  components: { AppCard, AppCardGrid, RecordActionMenu },
  setup: () => ({ cards: [...Object.values(entitySamples), longContentSample] }),
  template: `
    <AppCardGrid>
      <AppCard v-for="card in cards" :key="card.title" v-bind="card" clickable>
        <template #actions>
          <RecordActionMenu :title="'Actions for ' + card.title" can-view can-update />
        </template>
      </AppCard>
    </AppCardGrid>`,
})

const gridStory = (viewport: keyof typeof CARD_VIEWPORTS): Story => ({
  render: gridRender,
  decorators: [() => ({ template: '<div class="p-4"><story /></div>' })],
  parameters: {
    layout: 'fullscreen',
    viewport: { viewports: CARD_VIEWPORTS, defaultViewport: viewport },
  },
})

// Responsive mixed grid
export const GridMobile = gridStory('mobile')
export const GridTablet = gridStory('tablet')
export const GridDesktop = gridStory('desktop')

/** Media card built with slots, as the Events cards use it. */
export const MediaWithSlots: Story = {
  render: () => ({
    components: { AppCard },
    template: `
      <div class="max-w-sm p-6">
        <AppCard :avatar="false">
          <template #header>
            <div class="flex h-36 items-center justify-center bg-brand-primary-light text-brand-primary">
              <i class="pi pi-image text-role-section-heading" aria-hidden="true" />
            </div>
          </template>
          <template #title>Onam Celebration 2026</template>
          <template #subtitle>Main Auditorium</template>
          <template #content>
            <p class="text-role-label text-neutral-text-secondary">
              Pookalam competition, sadhya and cultural programmes.
            </p>
          </template>
          <template #footer>
            <p class="text-role-caption text-neutral-text-muted">Sep 5, 2026</p>
          </template>
        </AppCard>
      </div>`,
  }),
}
