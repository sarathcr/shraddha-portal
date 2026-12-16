import type { Meta, StoryObj } from '@storybook/vue3'
import { AppButton, PageLayout } from '@/shared/components'

const meta: Meta<typeof PageLayout> = {
  title: 'Shared/PageLayout',
  component: PageLayout,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    backLabel: { control: 'text' },
    backTo: { control: 'text' },
  },
}

export default meta
type Story = StoryObj<typeof PageLayout>

export const Default: Story = {
  args: { title: 'Roles & Access Management' },
  render: (args) => ({
    components: { PageLayout },
    setup() {
      return { args }
    },
    template: `
      <PageLayout v-bind="args">
        <section class="rounded-xl border border-neutral-divider bg-neutral-surface p-6">
          Page content goes here.
        </section>
      </PageLayout>
    `,
  }),
}

export const WithBackAndActions: Story = {
  args: { title: 'Request Details', backLabel: 'Back to Requests', backTo: '/requests' },
  render: (args) => ({
    components: { PageLayout, AppButton },
    setup() {
      return { args }
    },
    // Icon-only chevron at every width; backLabel is its accessible name and tooltip.
    // Outside the app router the control only emits `back`.
    template: `
      <PageLayout v-bind="args">
        <template #actions>
          <AppButton label="Edit" icon="pi pi-pencil" variant="secondary" size="small" />
          <AppButton label="Delete" icon="pi pi-trash" variant="danger" size="small" />
        </template>
        <section class="rounded-xl border border-neutral-divider bg-neutral-surface p-6">
          <h2 class="font-poppins text-role-section-heading font-semibold">Annual Cultural Fest Budget Approval</h2>
        </section>
      </PageLayout>
    `,
  }),
}
