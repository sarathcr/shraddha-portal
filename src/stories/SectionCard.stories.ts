import type { Meta, StoryObj } from '@storybook/vue3'
import { AppButton, SectionCard } from '@/shared/components'

const meta: Meta<typeof SectionCard> = {
  title: 'Shared/SectionCard',
  component: SectionCard,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    icon: { control: 'text' },
    tone: { control: 'select', options: ['neutral', 'brand', 'warning', 'error'] },
  },
  args: { title: 'Request Description' },
  render: (args) => ({
    components: { SectionCard },
    setup: () => ({ args }),
    template: `
      <SectionCard v-bind="args" class="max-w-2xl">
        <p class="text-role-body text-neutral-text">Requesting sanction for staging, audio systems, and catering.</p>
      </SectionCard>
    `,
  }),
}

export default meta
type Story = StoryObj<typeof SectionCard>

export const Titled: Story = {}

export const WithActions: Story = {
  args: { title: 'History' },
  render: (args) => ({
    components: { SectionCard },
    setup: () => ({ args }),
    template: `
      <SectionCard v-bind="args" class="max-w-2xl">
        <template #actions><span class="text-role-caption text-neutral-text-muted">3 events</span></template>
        <p class="text-role-body">Timeline entries go here.</p>
      </SectionCard>
    `,
  }),
}

export const WithFooter: Story = {
  args: {
    title: 'Revoke Approval',
    icon: 'pi pi-undo',
    tone: 'error',
    description: 'Revoking returns the final stage to active review.',
  },
  render: (args) => ({
    components: { SectionCard, AppButton },
    setup: () => ({ args }),
    template: `
      <SectionCard v-bind="args" class="max-w-2xl">
        <p class="text-role-body">A mandatory reason editor goes here.</p>
        <template #footer>
          <AppButton label="Cancel" variant="ghost" />
          <AppButton label="Confirm Revocation" icon="pi pi-undo" variant="danger" />
        </template>
      </SectionCard>
    `,
  }),
}

export const Untitled: Story = {
  args: { title: undefined },
}

export const Tones: Story = {
  render: () => ({
    components: { SectionCard },
    template: `
      <div class="grid max-w-3xl gap-4 sm:grid-cols-2">
        <SectionCard title="Neutral" tone="neutral"><p class="text-role-label">Default border</p></SectionCard>
        <SectionCard title="Approver Decision" tone="brand"><p class="text-role-label">Brand border</p></SectionCard>
        <SectionCard title="Address Concern" tone="warning"><p class="text-role-label">Warning border</p></SectionCard>
        <SectionCard title="Revoke Approval" tone="error"><p class="text-role-label">Error border</p></SectionCard>
      </div>
    `,
  }),
}
