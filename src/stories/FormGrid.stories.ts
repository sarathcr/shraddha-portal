import type { Meta, StoryObj } from '@storybook/vue3'
import { FormGrid } from '@/shared/components'

const meta: Meta<typeof FormGrid> = {
  title: 'Shared/FormGrid',
  component: FormGrid,
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof FormGrid>

export const Default: Story = {
  render: () => ({
    components: { FormGrid },
    template: `
      <FormGrid>
        <label class="flex flex-col gap-2 font-poppins text-sm">
          First name
          <input class="rounded-md border border-neutral-border px-3 py-2" value="Jamie" />
        </label>
        <label class="flex flex-col gap-2 font-poppins text-sm">
          Last name
          <input class="rounded-md border border-neutral-border px-3 py-2" value="Lee" />
        </label>
        <label class="flex flex-col gap-2 font-poppins text-sm md:col-span-2">
          Description
          <textarea class="rounded-md border border-neutral-border px-3 py-2" rows="3"></textarea>
        </label>
      </FormGrid>
    `,
  }),
}
