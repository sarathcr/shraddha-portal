import type { Meta, StoryObj } from '@storybook/vue3'
import { AppStatCard } from '@/shared/components'

const meta: Meta<typeof AppStatCard> = {
  title: 'Shared/AppStatCard',
  component: AppStatCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'KPI card shared by the dashboard and the Fund Collection summary: a title, a value, an ' +
          'optional `subtitle`, an icon in one of the colour pairs, and a trend (or `#footer`). ' +
          'The footer only renders with a trend or a footer slot.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof AppStatCard>

export const WithTrend: Story = {
  args: {
    title: 'Total Funds',
    value: '₹ 1.24 L',
    icon: 'pi-wallet',
    color: 'emerald',
    trendValue: '+8.5%',
    trendDirection: 'up',
    trendLabel: 'this quarter',
  },
}

export const WithSubtitle: Story = {
  args: {
    title: 'Monthly Contributions',
    value: '₹18,000.00',
    subtitle: '2 of 3 months completed',
    icon: 'pi-calendar',
    color: 'indigo',
  },
}

export const CollectionSummary: Story = {
  render: () => ({
    components: { AppStatCard },
    template: `
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AppStatCard title="Monthly Contributions" value="₹18,000.00" subtitle="2 of 3 months completed" icon="pi-calendar" color="indigo" />
        <AppStatCard title="Voluntary Contributions" value="₹7,500.00" subtitle="2 contributions" icon="pi-wallet" color="emerald" />
        <AppStatCard title="Total Collected" value="₹25,500.00" subtitle="₹20,000.00 transferred to treasurer" icon="pi-chart-line" color="blue" />
      </div>`,
  }),
}
