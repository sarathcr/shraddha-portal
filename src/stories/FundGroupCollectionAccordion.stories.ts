import type { Meta, StoryObj } from '@storybook/vue3'
import FundGroupCollectionAccordion from '@/modules/finance/components/FundGroupCollectionAccordion.vue'
import {
  fundGroupCollectionsSample,
  voluntaryGroupCollectionsSample,
} from './fixtures/fundCollection.sample'

const meta: Meta<typeof FundGroupCollectionAccordion> = {
  title: 'Finance/FundGroupCollectionAccordion',
  component: FundGroupCollectionAccordion,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'One `AccordionRow` per fund group, one open at a time. `FundGroupCollectionHeader` shows ' +
          'initials, name and coordinator, then Collected / Expected / Paid; on the right, outside ' +
          'the toggle, `FundGroupTransferStatus` shows View request (awaiting or transferred), the ' +
          'transfer status and the chevron. The body has Transfer to Treasurer (with ' +
          '`allowTransfer`; enabled only when the group `canTransfer`) or the transfer details, then ' +
          'the members. Pending members offer Add Amount and Mark as Paid, Paid members Edit and ' +
          'Delete Amount, marked members Remove Mark, in the row ⋮ menu; a group with a transfer ' +
          'awaiting approval or transferred offers none.',
      },
    },
  },
  argTypes: {
    onAdd: { action: 'add' },
    onEdit: { action: 'edit' },
    onDelete: { action: 'delete' },
    onTransfer: { action: 'transfer' },
    'onMark-paid': { action: 'mark-paid' },
    'onRemove-mark': { action: 'remove-mark' },
  },
}

export default meta
type Story = StoryObj<typeof FundGroupCollectionAccordion>

export const ReadOnly: Story = { args: { groups: fundGroupCollectionsSample } }

export const WithAmountActions: Story = {
  args: { groups: fundGroupCollectionsSample, canEdit: true, canDelete: true },
}

/** Not fully paid (disabled with a hint), ready to transfer, and transferred (details shown) */
export const WithTransferActions: Story = {
  args: { groups: fundGroupCollectionsSample, canEdit: true, canDelete: true, allowTransfer: true },
}

export const EditWithoutDelete: Story = {
  args: { groups: fundGroupCollectionsSample, canEdit: true, canDelete: false },
}

/** Every member paid or marked as paid; the marked member has a comment tooltip */
export const Completed: Story = {
  args: { groups: [fundGroupCollectionsSample[1]!], canEdit: true, canDelete: true },
}

/** Transferred: the details replace the button, and no member actions are offered */
export const Transferred: Story = {
  args: {
    groups: [fundGroupCollectionsSample[2]!],
    canEdit: true,
    canDelete: true,
    allowTransfer: true,
  },
}

/** No Expected block; the progress bar still shows members paid */
export const Voluntary: Story = {
  args: { groups: voluntaryGroupCollectionsSample, showDue: false, canEdit: true, canDelete: true },
}
