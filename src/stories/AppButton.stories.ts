import type { Meta, StoryObj } from '@storybook/vue3'
import { AppButton } from '@/shared/components'

const meta: Meta<typeof AppButton> = {
  title: 'Shared/AppButton',
  component: AppButton,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'danger', 'success', 'warning', 'ghost'],
    },
    outlined: { control: 'boolean' },
    size: {
      control: 'select',
      options: ['small', 'normal', 'large'],
    },
    label: { control: 'text' },
    icon: { control: 'text' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppButton>

export const Primary: Story = {
  args: {
    label: 'Primary Button',
    variant: 'primary',
  },
}

export const Secondary: Story = {
  args: {
    label: 'Secondary Button',
    variant: 'secondary',
  },
}

export const Danger: Story = {
  args: {
    label: 'Delete Item',
    variant: 'danger',
    icon: 'pi pi-trash',
  },
}

export const Success: Story = {
  args: {
    label: 'Approve',
    variant: 'success',
    icon: 'pi pi-check',
  },
}

export const Warning: Story = {
  args: {
    label: 'Raise a Concern',
    variant: 'warning',
    icon: 'pi pi-exclamation-triangle',
  },
}

export const Outlined: Story = {
  render: () => ({
    components: { AppButton },
    template: `
      <div class="flex flex-wrap gap-3">
        <AppButton label="Primary" variant="primary" outlined />
        <AppButton label="Revoke" variant="danger" icon="pi pi-undo" outlined />
        <AppButton label="Approve" variant="success" outlined />
        <AppButton label="Raise a Concern" variant="warning" outlined />
      </div>
    `,
  }),
}

export const Ghost: Story = {
  args: {
    label: 'Ghost Action',
    variant: 'ghost',
    icon: 'pi pi-refresh',
  },
}

export const WithIcon: Story = {
  args: {
    label: 'New Committee',
    icon: 'pi pi-plus',
    variant: 'primary',
  },
}

export const Loading: Story = {
  args: {
    label: 'Saving...',
    loading: true,
    variant: 'primary',
  },
}

export const Small: Story = {
  args: {
    label: 'Small Button',
    size: 'small',
    variant: 'primary',
  },
}

/** All three sizes side by side, so their proportions can be compared. */
export const Sizes: Story = {
  render: () => ({
    components: { AppButton },
    setup: () => ({ sizes: ['small', 'normal', 'large'] as const }),
    template: `
      <div class="flex flex-col gap-4 font-poppins">
        <div v-for="size in sizes" :key="size" class="flex items-center gap-3">
          <span class="w-14 text-xs text-neutral-text-muted">{{ size }}</span>
          <AppButton :size="size" label="Save" />
          <AppButton :size="size" label="Save changes" icon="pi pi-check" />
          <AppButton :size="size" label="Cancel" variant="secondary" />
          <AppButton :size="size" icon="pi pi-trash" variant="danger" aria-label="Delete" />
        </div>
      </div>
    `,
  }),
}
