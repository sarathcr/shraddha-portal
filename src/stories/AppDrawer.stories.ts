import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { AppButton, AppDrawer } from '@/shared/components'

const meta: Meta<typeof AppDrawer> = {
  title: 'Shared/AppDrawer',
  component: AppDrawer,
  tags: ['autodocs'],
  argTypes: {
    position: {
      control: 'select',
      options: ['left', 'right', 'top', 'bottom', 'full'],
    },
    header: { control: 'text' },
  },
}

export default meta
type Story = StoryObj<typeof AppDrawer>

export const RightDrawer: Story = {
  render: (args) => ({
    components: { AppDrawer, AppButton },
    setup() {
      const visible = ref(false)
      return { args, visible }
    },
    template: `
      <div>
        <AppButton label="Open Side Drawer" variant="primary" @click="visible = true" />
        <AppDrawer v-bind="args" v-model:visible="visible" class="!w-[380px]">
          <div class="p-4 font-poppins flex flex-col gap-3">
            <h4 class="font-semibold text-neutral-text">Drawer Details</h4>
            <p class="text-xs text-neutral-text-muted">
              AppDrawer encapsulating PrimeVue Drawer with Shraddha design tokens.
            </p>
          </div>
        </AppDrawer>
      </div>
    `,
  }),
  args: {
    position: 'right',
    header: 'Audit Drawer',
  },
}
