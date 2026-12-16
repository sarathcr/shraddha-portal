import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import ApprovalFlowConfigurator from '@/modules/request-management/components/ApprovalFlowConfigurator.vue'
import ApprovalFlowStageRow from '@/modules/request-management/components/ApprovalFlowStageRow.vue'
import { requestService } from '@/modules/request-management/services/requestService'
import type {
  ApproverUser,
  CreateStagePayload,
} from '@/modules/request-management/types/request.types'

const APPROVERS: ApproverUser[] = [
  { userId: 13, name: 'HR Manager', email: 'hr@shraddha.org', department: 'HR' },
  { userId: 14, name: 'Finance Controller', email: 'finance@shraddha.org', department: 'Finance' },
  {
    userId: 15,
    name: 'Department Manager',
    email: 'manager@shraddha.org',
    department: 'Engineering',
  },
]

const STAGES: CreateStagePayload[] = [
  {
    sequence: 1,
    title: 'Committee President',
    approverUserId: 12,
    approverName: 'Anita Rao',
    approverEmail: 'president@shraddha.org',
  },
  {
    sequence: 2,
    title: 'HR',
    approverUserId: 13,
    approverName: 'HR Manager',
    approverEmail: 'hr@shraddha.org',
  },
  {
    sequence: 3,
    title: 'Finance',
    approverUserId: 14,
    approverName: 'Finance Controller',
    approverEmail: 'finance@shraddha.org',
  },
]

// Storybook has no API, so the approver search answers from this list
requestService.searchApprovers = async (query?: string) =>
  APPROVERS.filter(
    (a) => !query || `${a.name} ${a.email}`.toLowerCase().includes(query.toLowerCase()),
  )

const meta: Meta<typeof ApprovalFlowConfigurator> = {
  title: 'Request Management/ApprovalFlowConfigurator',
  component: ApprovalFlowConfigurator,
  tags: ['autodocs'],
  argTypes: { readOnly: { control: 'boolean' } },
  parameters: {
    docs: {
      description: {
        component:
          'Stage 1 is locked to the Committee President. Hover a later stage to see its grip, raised border, and grab cursor; drag it and a drop line marks where it will land.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof ApprovalFlowConfigurator>

/** Live: hover Stage 2 or 3 for the grip, then drag one above or below the other. */
export const HoverAndDrag: Story = {
  render: (args) => ({
    components: { ApprovalFlowConfigurator },
    setup: () => ({ args, stages: ref(STAGES.map((s) => ({ ...s }))) }),
    template: '<ApprovalFlowConfigurator v-bind="args" v-model="stages" />',
  }),
}

export const ReadOnly: Story = {
  args: { readOnly: true },
  render: HoverAndDrag.render,
}

/** Each row state, side by side: locked Stage 1, a dragged placeholder, and both drop lines. */
export const RowStates: Story = {
  render: () => ({
    components: { ApprovalFlowStageRow },
    setup: () => ({ STAGES, APPROVERS }),
    template: `
      <div class="flex max-w-3xl flex-col gap-2">
        <p class="text-role-caption text-neutral-text-muted">Locked Stage 1</p>
        <ApprovalFlowStageRow :stage="STAGES[0]" :index="0" :available-approvers="APPROVERS" />
        <p class="text-role-caption text-neutral-text-muted">Dragging Stage 3: placeholder, with the drop line above Stage 2</p>
        <ApprovalFlowStageRow :stage="STAGES[1]" :index="1" :available-approvers="APPROVERS" drop-edge="before" />
        <ApprovalFlowStageRow :stage="STAGES[2]" :index="2" :available-approvers="APPROVERS" is-dragged />
        <p class="text-role-caption text-neutral-text-muted">Drop line below a stage</p>
        <ApprovalFlowStageRow :stage="STAGES[1]" :index="1" :available-approvers="APPROVERS" drop-edge="after" />
      </div>
    `,
  }),
}
