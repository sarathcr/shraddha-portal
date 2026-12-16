import type { Meta, StoryObj } from '@storybook/vue3'
import { AppButton, AppConfirmPopup } from '@/shared/components'
import { useConfirm } from 'primevue/useconfirm'

const meta: Meta<typeof AppConfirmPopup> = {
  title: 'Shared/AppConfirmPopup',
  component: AppConfirmPopup,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof AppConfirmPopup>

export const Default: Story = {
  render: (args) => ({
    components: { AppConfirmPopup, AppButton },
    setup() {
      const confirm = useConfirm()
      const requireConfirmation = (event: Event) => {
        confirm.require({
          target: event.currentTarget as HTMLElement,
          message: 'Are you sure you want to proceed?',
          icon: 'pi pi-exclamation-triangle',
          rejectProps: {
            label: 'Cancel',
            severity: 'secondary',
            outlined: true,
          },
          acceptProps: {
            label: 'Confirm',
          },
        })
      }
      return { args, requireConfirmation }
    },
    template: `
      <div>
        <AppConfirmPopup v-bind="args" />
        <AppButton label="Confirm Action" variant="danger" @click="requireConfirmation" />
      </div>
    `,
  }),
}
