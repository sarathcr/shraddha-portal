import type { Meta, StoryObj } from '@storybook/vue3'
import AppBadge from '@/shared/components/AppBadge.vue'

const meta: Meta<typeof AppBadge> = {
  title: 'Shared/AppBadge',
  component: AppBadge,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'text' },
    tone: {
      control: 'select',
      options: ['success', 'neutral', 'brand', 'warning', 'danger', 'inverse'],
    },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
  args: { value: 'Active', tone: 'success', size: 'md' },
}

export default meta
type Story = StoryObj<typeof AppBadge>

export const Default: Story = {}

export const Inactive: Story = {
  args: { value: 'Inactive', tone: 'neutral' },
}

export const AllTones: Story = {
  render: () => ({
    components: { AppBadge },
    template: `
      <div class="flex flex-col gap-4 font-poppins">
        <div v-for="size in ['md', 'sm']" :key="size" class="flex flex-wrap items-center gap-2">
          <span class="w-8 text-role-caption text-neutral-text-muted">{{ size }}</span>
          <AppBadge value="Active" tone="success" :size="size" />
          <AppBadge value="Inactive" tone="neutral" :size="size" />
          <AppBadge value="Admin" tone="brand" :size="size" />
          <AppBadge value="Ongoing" tone="warning" :size="size" />
          <AppBadge value="Deleted" tone="danger" :size="size" />
        </div>
      </div>
    `,
  }),
}

export const OnPrimaryBackground: Story = {
  render: () => ({
    components: { AppBadge },
    template: `
      <div class="flex flex-wrap items-center gap-2 rounded-shr-12 bg-brand-primary p-4 font-poppins">
        <AppBadge tone="inverse" class="gap-1.5">
          <span class="size-1.5 rounded-full bg-green-400" aria-hidden="true" />Active
        </AppBadge>
        <AppBadge value="Manager" tone="inverse" size="sm" />
        <AppBadge value="Admin" tone="inverse" size="sm" />
      </div>
    `,
  }),
}

export const PermissionChanges: Story = {
  render: () => ({
    components: { AppBadge },
    template: `
      <div class="flex flex-col gap-2 font-poppins">
        <div class="flex flex-wrap gap-1"><AppBadge v-for="p in ['read', 'create', 'update']" :key="p" :value="p" tone="brand" class="capitalize" /></div>
        <div class="flex flex-wrap gap-1"><AppBadge value="update" tone="success" class="capitalize" /></div>
        <div class="flex flex-wrap gap-1"><AppBadge value="delete" tone="neutral" class="capitalize line-through" /></div>
      </div>
    `,
  }),
}
