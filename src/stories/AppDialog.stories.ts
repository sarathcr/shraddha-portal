import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { AppButton, AppDialog, DialogFooter } from '@/shared/components'

const meta: Meta<typeof AppDialog> = {
  title: 'Shared/AppDialog',
  component: AppDialog,
  tags: ['autodocs'],
  argTypes: {
    header: { control: 'text' },
    modal: { control: 'boolean' },
    closable: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof AppDialog>

export const Default: Story = {
  render: (args) => ({
    components: { AppDialog, AppButton, DialogFooter },
    setup() {
      const visible = ref(false)
      return { args, visible }
    },
    template: `
      <div>
        <AppButton label="Open Dialog" variant="primary" @click="visible = true" />
        <AppDialog v-bind="args" v-model:visible="visible" :style="{ width: '32rem' }">
          <p class="font-poppins text-sm text-neutral-text">
            This is an encapsulated modal dialog content using AppDialog from shared components.
          </p>
          <template #footer>
            <DialogFooter @cancel="visible = false" @submit="visible = false" />
          </template>
        </AppDialog>
      </div>
    `,
  }),
  args: {
    header: 'Request Confirmation',
    modal: true,
    closable: true,
  },
}
