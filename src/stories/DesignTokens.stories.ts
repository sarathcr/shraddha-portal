import type { Meta, StoryObj } from '@storybook/vue3'
import DesignTokenSection from './components/DesignTokenSection.vue'

const meta: Meta<typeof DesignTokenSection> = {
  title: 'Design System',
  component: DesignTokenSection,
  argTypes: {
    section: { control: false, table: { disable: true } },
  },
}

export default meta
type Story = StoryObj<typeof DesignTokenSection>

export const Colors: Story = { args: { section: 'colors' } }
export const Spacing: Story = { args: { section: 'spacing' } }
export const Radius: Story = { args: { section: 'radii' } }
export const Borders: Story = { args: { section: 'borders' } }
export const Shadows: Story = { args: { section: 'shadows' } }
export const Supporting: Story = { args: { section: 'supporting' } }
