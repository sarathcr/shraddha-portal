import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, ref, watch } from 'vue'
import { expect, fn, userEvent, waitFor, within } from '@storybook/test'
import { AdvancedFilter, AdvancedFilterButton, BaseTable } from '@/shared/components'
import type { ColumnDef } from '@/shared/types/baseTable.types'
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'
import { formatDate } from '@/shared/utils/dateUtils'
import {
  ROLE_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  filterSampleMembers,
  sampleFilterFields,
  sampleMembers,
  toQueryParams,
} from './fixtures/advancedFilter.sample'

const FIELD_CONFIG_DOCS = `
A configuration-driven filter form that opens in the shared right-side drawer. The drawer edits a
**draft**: **Apply** emits the values and closes, **Reset** restores defaults and stays open, and
closing any other way (close icon, Escape, mask) discards the draft.

Pair it with \`AdvancedFilterButton\`, which shows how many applied filters are active.

### \`FilterFieldConfig\`

| Property | Type | Description |
| --- | --- | --- |
| \`key\` | \`string\` | **Required.** Unique; the property name in emitted values. Duplicates are warned about in development and only the first is rendered. |
| \`type\` | \`'text' \\| 'select' \\| 'multiselect' \\| 'date' \\| 'daterange'\` | **Required.** Control to render. |
| \`label\` | \`string\` | **Required.** Visible label, linked to the control through \`for\`/\`id\` (\`adv-filter-<key>\`). |
| \`placeholder\` | \`string\` | Placeholder text. |
| \`options\` | \`FilterOption[]\` | Required for \`select\` and \`multiselect\`. |
| \`optionLabel\` / \`optionValue\` | \`string\` | Option keys; default \`'label'\` / \`'value'\`. |
| \`defaultValue\` | \`FilterValue\` | Restored on Reset and used for the active count; empty when omitted. |
| \`filterable\` | \`boolean\` | Search box inside the select / multiselect panel. |
| \`minDate\` / \`maxDate\` | \`Date\` | Selectable range for \`date\` and \`daterange\`. |
| \`dateFormat\` | \`string\` | Default \`'dd/mm/yy'\`. |
| \`disabled\` | \`boolean\` | Disables the control. |
| \`colSpan\` | \`1 \\| 2\` | Columns spanned once the drawer body is **640px or wider** (container query, not viewport). Only matters when the page widens the drawer with a width class such as \`!w-[720px]\`. |

### Emitted values

One entry per configured key. Text is trimmed; \`''\`, \`[]\` and \`[null, null]\` become \`null\`.
\`date\` emits a \`Date\`, \`daterange\` a \`[start, end]\` tuple. Converting dates for the API is the
page's job — the Playground shows the recommended mapping to ISO calendar days.
`

const meta: Meta<typeof AdvancedFilter> = {
  title: 'Shared/AdvancedFilter',
  component: AdvancedFilter,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: { component: FIELD_CONFIG_DOCS },
      // Each story in its own iframe, so the modal drawers do not stack on the docs page
      story: { inline: false, iframeHeight: 640 },
    },
  },
  argTypes: {
    visible: { control: 'boolean', description: 'Drawer visibility (`v-model:visible`).' },
    modelValue: {
      control: 'object',
      description: 'Applied values (`v-model`). The drawer edits a draft copy.',
    },
    fields: { control: 'object', description: 'Field configuration (`FilterFieldConfig[]`).' },
    title: {
      control: 'text',
      description: 'Drawer header.',
      table: { defaultValue: { summary: 'Filters' } },
    },
    loading: { control: 'boolean', description: 'Shows the skeleton and disables the footer.' },
    applyLabel: { control: 'text', table: { defaultValue: { summary: 'Apply' } } },
    resetLabel: { control: 'text', table: { defaultValue: { summary: 'Reset' } } },
    'onUpdate:visible': {
      description: '`(value: boolean)` — dismiss, or `false` after Apply.',
      table: { category: 'events' },
    },
    'onUpdate:modelValue': {
      description: '`(values: FilterValues)` — on Apply and on Reset.',
      table: { category: 'events' },
    },
    onApply: {
      description: '`(values: FilterValues)` — Apply clicked; the drawer closes.',
      table: { category: 'events' },
    },
    onReset: {
      description: '`(values: FilterValues)` — defaults restored; the drawer stays open.',
      table: { category: 'events' },
    },
  },
  args: {
    visible: true,
    modelValue: {},
    fields: sampleFilterFields,
    loading: false,
    onApply: fn(),
    onReset: fn(),
    'onUpdate:visible': fn(),
    'onUpdate:modelValue': fn(),
  },
}

export default meta
type Story = StoryObj<typeof AdvancedFilter>

/** Trigger plus drawer, with `visible` and the applied values kept in local state */
const renderDrawer =
  (drawerClass = ''): Story['render'] =>
  (args) => ({
    components: { AdvancedFilter, AdvancedFilterButton },
    setup() {
      const visible = ref(args.visible)
      const applied = ref<FilterValues>({ ...args.modelValue })
      watch(
        () => args.visible,
        (v) => (visible.value = v),
      )
      return { args, visible, applied, drawerClass }
    },
    template: `
      <div class="p-6 font-poppins">
        <AdvancedFilterButton :fields="args.fields" :modelValue="applied" @click="visible = true" />
        <AdvancedFilter v-bind="args" v-model:visible="visible" v-model="applied" :class="drawerClass" />
      </div>`,
  })

export const AllFieldTypes: Story = { render: renderDrawer() }

export const TextAndSelect: Story = {
  render: renderDrawer(),
  args: {
    fields: [
      { key: 'name', type: 'text', label: 'Name', placeholder: 'Search by name' },
      { key: 'status', type: 'select', label: 'Status', options: STATUS_OPTIONS },
    ],
  },
}

const fieldsWithDefaults: FilterFieldConfig[] = [
  {
    key: 'status',
    type: 'select',
    label: 'Status',
    options: STATUS_OPTIONS,
    defaultValue: 'active',
  },
  { key: 'type', type: 'select', label: 'Type', options: TYPE_OPTIONS, defaultValue: 'employee' },
  {
    key: 'roles',
    type: 'multiselect',
    label: 'Roles',
    options: ROLE_OPTIONS,
    defaultValue: ['viewer'],
  },
  { key: 'name', type: 'text', label: 'Name' },
]

/** Reset restores these defaults; values equal to a default do not count as active. */
export const WithDefaults: Story = {
  render: renderDrawer(),
  args: { fields: fieldsWithDefaults, modelValue: { status: 'inactive' } },
}

/** The page widens the drawer, so its body passes 640px and switches to two columns. */
export const TwoColumnLayout: Story = {
  render: renderDrawer('!w-[720px]'),
}

export const Empty: Story = { render: renderDrawer(), args: { fields: [] } }

export const Loading: Story = { render: renderDrawer(), args: { loading: true } }

const tableColumns: ColumnDef[] = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status' },
  { key: 'roles', label: 'Roles' },
  { key: 'type', label: 'Type' },
  { key: 'joinedOn', label: 'Joined' },
  { key: 'lastActive', label: 'Last active' },
]

/** Trigger, drawer, a table filtered in memory, and the applied values as JSON */
export const Playground: Story = {
  render: (args) => ({
    components: { AdvancedFilter, AdvancedFilterButton, BaseTable },
    setup() {
      const visible = ref(false)
      const applied = ref<FilterValues>({})
      const filtered = computed(() => filterSampleMembers(sampleMembers, applied.value))
      const rows = computed(() =>
        filtered.value.map((m) => ({
          ...m,
          roles: m.roles.join(', '),
          joinedOn: formatDate(m.joinedOn),
          lastActive: formatDate(m.lastActive),
        })),
      )
      const json = (v: unknown) => JSON.stringify(v, null, 2)
      const query = computed(() => toQueryParams(applied.value))
      return {
        args,
        visible,
        applied,
        filtered,
        rows,
        tableColumns,
        json,
        query,
        total: sampleMembers.length,
      }
    },
    template: `
      <div class="flex flex-col gap-4 p-6 font-poppins">
        <div class="flex items-center justify-between gap-4">
          <p class="text-role-label text-neutral-text-secondary" data-testid="result-count">
            Showing {{ filtered.length }} of {{ total }} members
          </p>
          <AdvancedFilterButton :fields="args.fields" :modelValue="applied" @click="visible = true" />
        </div>
        <BaseTable :columns="tableColumns" :rows="rows" :lazy="false" paginator :rowsPerPage="10" :totalRecords="rows.length" />
        <div class="grid gap-4 md:grid-cols-2">
          <div>
            <p class="text-role-label font-semibold">Applied values</p>
            <pre class="text-shr-xs bg-neutral-background rounded-lg p-3 overflow-auto" data-testid="applied-json">{{ json(applied) }}</pre>
          </div>
          <div>
            <p class="text-role-label font-semibold">Query params (Date → ISO day)</p>
            <pre class="text-shr-xs bg-neutral-background rounded-lg p-3 overflow-auto">{{ json(query) }}</pre>
          </div>
        </div>
        <AdvancedFilter v-bind="args" v-model:visible="visible" v-model="applied" />
      </div>`,
  }),
  args: { visible: false },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    // The drawer is teleported to <body>
    const page = within(canvasElement.ownerDocument.body)
    const count = () => canvas.getByTestId('result-count')

    await step('Open the drawer from the trigger', async () => {
      await expect(count()).toHaveTextContent('Showing 25 of 25')
      await userEvent.click(canvas.getByTestId('advanced-filter-button'))
    })

    const dialog = within(await page.findByRole('dialog', { name: 'Filters' }))

    await step('Filter by name and apply', async () => {
      await userEvent.type(dialog.getByLabelText('Name'), 'Asha')
      await userEvent.click(dialog.getByRole('button', { name: 'Apply' }))
      await waitFor(() => expect(count()).toHaveTextContent('Showing 5 of 25'))
      await expect(canvas.getByTestId('advanced-filter-count')).toHaveTextContent('1')
      await expect(canvas.getByRole('button', { name: 'Filters, 1 active' })).toBeInTheDocument()
    })

    await step('Reset restores the defaults', async () => {
      await userEvent.click(canvas.getByTestId('advanced-filter-button'))
      const reopened = within(await page.findByRole('dialog', { name: 'Filters' }))
      await expect(reopened.getByLabelText('Name')).toHaveValue('Asha')
      await userEvent.click(reopened.getByRole('button', { name: 'Reset' }))
      await waitFor(() => expect(count()).toHaveTextContent('Showing 25 of 25'))
      await expect(reopened.getByLabelText('Name')).toHaveValue('')
      await expect(canvas.queryByTestId('advanced-filter-count')).not.toBeInTheDocument()
      await expect(canvas.getByTestId('applied-json')).toHaveTextContent('"type": "all"')
      await userEvent.keyboard('{Escape}')
    })
  },
}
