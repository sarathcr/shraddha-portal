import type { Meta, StoryObj } from '@storybook/vue3'
import { AppLoader } from '@/shared/components'

const meta: Meta<typeof AppLoader> = {
  title: 'Shared/AppLoader',
  component: AppLoader,
  tags: ['autodocs'],
  argTypes: {
    visible: { control: 'boolean' },
    title: { control: 'text' },
    icon: { control: 'text' },
    progressDuration: { control: 'number' },
    showProgress: { control: 'boolean' },
    fullscreen: { control: 'boolean' },
  },
  args: {
    visible: true,
    title: 'Loading',
    icon: 'pi pi-sync',
    showProgress: true,
    fullscreen: false,
  },
  // Contained preview so the overlay doesn't cover the docs page
  render: (args) => ({
    components: { AppLoader },
    setup: () => ({ args }),
    template: `
      <div class="relative h-72 w-full overflow-hidden rounded-shr-12 border border-neutral-border bg-neutral-surface">
        <AppLoader v-bind="args" />
      </div>
    `,
  }),
}

export default meta
type Story = StoryObj<typeof AppLoader>

export const Default: Story = {}

export const SigningIn: Story = {
  args: { title: 'Signing you in', icon: 'pi pi-sign-in' },
}

export const SigningOut: Story = {
  args: { title: 'Signing you out', icon: 'pi pi-sign-out', progressDuration: 1400 },
}

export const WithoutProgress: Story = {
  args: { showProgress: false },
}

export const Fullscreen: Story = {
  args: { fullscreen: true },
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, iframeHeight: 400 } } },
}
