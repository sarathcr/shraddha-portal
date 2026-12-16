import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { AppTabList, AppTabPanel, AppTabPanels, AppTabs } from '@/shared/components'

/**
 * The tab set is built from four pieces used together:
 * - `AppTabs`: container that owns the active tab (`v-model:value`)
 * - `AppTabList`: the row of tab headers, rendered from a `tabs` array
 * - `AppTabPanels` / `AppTabPanel`: the content shown for each tab `value`
 */
const meta: Meta<typeof AppTabs> = {
  title: 'Shared/AppTabs',
  component: AppTabs,
  subcomponents: { AppTabList, AppTabPanels, AppTabPanel },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof AppTabs>

const renderTabs =
  (tabItems: { value: string; title: string; icon?: string }[]): Story['render'] =>
  (args) => ({
    components: { AppTabs, AppTabList, AppTabPanels, AppTabPanel },
    setup() {
      const activeTab = ref(String(args.value))
      return { args, activeTab, tabItems }
    },
    template: `
      <AppTabs v-bind="args" v-model:value="activeTab">
        <AppTabList :tabs="tabItems" :selected-value="activeTab" />
        <AppTabPanels>
          <AppTabPanel v-for="tab in tabItems" :key="tab.value" :value="tab.value">
            <div class="p-4 font-poppins text-sm">{{ tab.title }} content</div>
          </AppTabPanel>
        </AppTabPanels>
      </AppTabs>
    `,
  })

export const Default: Story = {
  render: renderTabs([
    { value: 'users', title: 'Users', icon: 'pi pi-users' },
    { value: 'roles', title: 'Roles', icon: 'pi pi-shield' },
  ]),
  args: { value: 'users' },
}

export const WithoutIcons: Story = {
  render: renderTabs([
    { value: 'general', title: 'General' },
    { value: 'security', title: 'Security' },
    { value: 'notifications', title: 'Notifications' },
  ]),
  args: { value: 'general' },
}
