import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { AppButton, AppMenu, type MenuItem } from '@/shared/components'

const meta: Meta<typeof AppMenu> = {
  title: 'Shared/AppMenu',
  component: AppMenu,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof AppMenu>

const sampleItems: MenuItem[] = [
  { label: 'View Details', icon: 'pi pi-eye' },
  { label: 'Edit', icon: 'pi pi-pencil' },
  { separator: true },
  { label: 'Delete', icon: 'pi pi-trash', class: 'text-red-500' },
]

export const PopupMenu: Story = {
  render: (args) => ({
    components: { AppMenu, AppButton },
    setup() {
      const menu = ref<InstanceType<typeof AppMenu> | null>(null)
      const toggle = (event: Event) => {
        menu.value?.toggle(event)
      }
      return { args, menu, toggle }
    },
    template: `
      <div>
        <AppButton label="Actions" icon="pi pi-ellipsis-v" variant="secondary" @click="toggle" />
        <AppMenu ref="menu" v-bind="args" :popup="true" />
      </div>
    `,
  }),
  args: {
    model: sampleItems,
  },
}
