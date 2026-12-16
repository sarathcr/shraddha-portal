import type { Meta, StoryObj } from '@storybook/vue3'
import { AppAlert, AppButton } from '@/shared/components'

const meta: Meta<typeof AppAlert> = {
  title: 'Shared/AppAlert',
  component: AppAlert,
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'select', options: ['info', 'success', 'warning', 'error'] },
    title: { control: 'text' },
    message: { control: 'text' },
    icon: { control: 'text' },
  },
  args: { tone: 'info', message: 'Your changes are saved as a draft.' },
}

export default meta
type Story = StoryObj<typeof AppAlert>

export const Default: Story = {}

export const AllTones: Story = {
  render: () => ({
    components: { AppAlert },
    template: `
      <div class="flex flex-col gap-3 max-w-xl">
        <AppAlert tone="info" message="Approvals are routed in stage order." />
        <AppAlert tone="success" message="Request submitted for approval." />
        <AppAlert tone="warning" message="A concern has been raised on this request." />
        <AppAlert tone="error" message="An active Committee President is required." />
      </div>
    `,
  }),
}

export const WithTitle: Story = {
  args: {
    tone: 'warning',
    title: 'Action Required: A concern has been raised regarding your request',
    message: 'Review the remarks, add clarifications, and choose Re-continue Flow.',
  },
}

export const WithActions: Story = {
  render: () => ({
    components: { AppAlert, AppButton },
    template: `
      <AppAlert tone="error" title="Request Not Found" message="The requested item could not be retrieved." class="max-w-xl">
        <template #actions>
          <AppButton label="Go to Requests" size="small" />
        </template>
      </AppAlert>
    `,
  }),
}
