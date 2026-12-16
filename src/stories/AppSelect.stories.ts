import type { Meta, StoryObj } from '@storybook/vue3'
import { AppSelect } from '@/shared/components'

const meta: Meta<typeof AppSelect> = {
  title: 'Shared/AppSelect',
  component: AppSelect,
  tags: ['autodocs'],
  argTypes: {
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    size: { control: 'select', options: [undefined, 'small', 'normal'] },
  },
}

export default meta
type Story = StoryObj<typeof AppSelect>

const sampleOptions = [
  { label: 'Pending', value: 'Pending' },
  { label: 'Approved', value: 'Approved' },
  { label: 'Cancelled', value: 'Cancelled' },
  { label: 'Concern Raised', value: 'ConcernRaised' },
]

export const Default: Story = {
  args: {
    options: sampleOptions,
    optionLabel: 'label',
    optionValue: 'value',
    placeholder: 'Select a status...',
  },
}

export const Selected: Story = {
  args: {
    options: sampleOptions,
    optionLabel: 'label',
    optionValue: 'value',
    modelValue: 'Approved',
    placeholder: 'Select a status...',
  },
}

export const Loading: Story = {
  args: {
    options: sampleOptions,
    optionLabel: 'label',
    placeholder: 'Loading options...',
    loading: true,
  },
}

export const Disabled: Story = {
  args: {
    options: sampleOptions,
    optionLabel: 'label',
    modelValue: 'Pending',
    disabled: true,
  },
}

export const ToolbarSizes: Story = {
  render: () => ({
    components: { AppSelect },
    setup: () => ({ sampleOptions }),
    template: `
      <div class="flex flex-col gap-3 w-60">
        <AppSelect :options="sampleOptions" option-label="label" placeholder="Default" />
        <AppSelect :options="sampleOptions" option-label="label" placeholder="Normal" size="normal" />
        <AppSelect :options="sampleOptions" option-label="label" placeholder="Small" size="small" />
      </div>
    `,
  }),
}
