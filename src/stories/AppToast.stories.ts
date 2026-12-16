import type { Meta, StoryObj } from '@storybook/vue3'
import { AppButton, AppToast } from '@/shared/components'
import { useAppToast } from '@/shared/composables/useAppToast'

const meta: Meta<typeof AppToast> = {
  title: 'Shared/AppToast',
  component: AppToast,
  tags: ['autodocs'],
  argTypes: {
    position: {
      control: 'select',
      options: [
        'top-right',
        'top-left',
        'bottom-right',
        'bottom-left',
        'top-center',
        'bottom-center',
        'center',
      ],
    },
  },
}

export default meta
type Story = StoryObj<typeof AppToast>

export const Default: Story = {
  render: (args) => ({
    components: { AppToast, AppButton },
    setup() {
      const toast = useAppToast()
      const showSuccess = () => {
        toast.add({
          severity: 'success',
          summary: 'Operation Succeeded',
          detail: 'Request details updated successfully',
          life: 3000,
        })
      }
      const showError = () => {
        toast.add({
          severity: 'error',
          summary: 'Operation Failed',
          detail: 'Could not complete the action',
          life: 3000,
        })
      }
      return { args, showSuccess, showError }
    },
    template: `
      <div class="flex gap-4">
        <AppToast v-bind="args" />
        <AppButton label="Show Success Toast" variant="primary" @click="showSuccess" />
        <AppButton label="Show Error Toast" variant="danger" @click="showError" />
      </div>
    `,
  }),
  args: {
    position: 'top-right',
  },
}
