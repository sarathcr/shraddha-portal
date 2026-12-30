import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import CommitteeForm from './CommitteeForm.vue'

const state = vi.hoisted(() => ({
  addCommittee: vi.fn(),
  handleEdit: vi.fn(),
}))

vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: vi.fn() }) }))
vi.mock('../composables/useCommitte', () => ({
  ACTIVE_COMMITTEE_WARNING: 'Another committee is already active.',
  committeeRoles: ref([
    { label: 'President', value: 'r1' },
    { label: 'Secretary', value: 'r2' },
    { label: 'Treasurer', value: 'r3' },
    { label: 'AssistantTreasurer', value: 'r4' },
    { label: 'Executive Committee Member', value: 'r5' },
  ]),
  getRolesData: vi.fn().mockResolvedValue([]),
  getUsersData: vi
    .fn()
    .mockResolvedValue(
      ['u1', 'u2', 'u3', 'u4', 'u5'].map((id) => ({ id, name: `User ${id}`, roles: [] })),
    ),
  useCommittee: () => ({ addCommittee: state.addCommittee, handleEdit: state.handleEdit }),
}))

const stub = (name: string) =>
  defineComponent({
    name,
    props: ['modelValue', 'inputId', 'disabled'],
    emits: ['update:modelValue'],
    template: `<div class="stub-${name}" :data-disabled="disabled"><slot /></div>`,
  })

const year = new Date().getFullYear()

const mountForm = (
  committee: unknown = null,
  extra: Record<string, unknown> = {},
  extraStubs: Record<string, unknown> = {},
) =>
  mount(CommitteeForm, {
    props: { coremembers: [], executivemembers: [], committee: committee as never, ...extra },
    global: {
      stubs: {
        FloatLabel: { template: '<div class="float-label"><slot /></div>' },
        InputText: stub('InputText'),
        DatePicker: stub('DatePicker'),
        Select: stub('Select'),
        MultiSelect: stub('MultiSelect'),
        ToggleSwitch: stub('ToggleSwitch'),
        ConfirmDialog: {
          name: 'ConfirmDialog',
          props: ['visible'],
          emits: ['confirm', 'update:visible'],
          template:
            '<div v-if="visible" class="confirm-dialog"><button class="do-confirm" @click="$emit(\'confirm\')" /></div>',
        },
        CommitteeMemberSkelton: true,
        CommiteeExecutiveSkelton: true,
        ...extraStubs,
      },
    },
  })

beforeEach(() => vi.clearAllMocks())

describe('CommitteeForm layout', () => {
  it('renders the three sections in order', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const headings = wrapper.findAll('h3').map((h) => h.text())
    expect(headings).toEqual(['Committee Details', 'Core Members', 'Executive Members'])
  })

  it('uses floating labels and shows President, Secretary and Treasurer from the start', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const labels = wrapper.findAll('.float-label label').map((l) => l.text())
    expect(labels).toEqual([
      'Start Date *',
      'End Date *',
      'Committee Year',
      'Core Member Roles *',
      'President *',
      'Secretary *',
      'Treasurer *',
      'Executive Committee Member *',
    ])
    expect(wrapper.findAll('.stub-Select')).toHaveLength(3)
  })

  it('keeps the mandatory roles selected and disabled in the role picker', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const multi = wrapper.findAllComponents({ name: 'MultiSelect' })[0]
    const options = multi.vm.$attrs.options as { value: string; disabled?: boolean }[]
    expect(options.filter((o) => o.disabled).map((o) => o.value)).toEqual(['r1', 'r2', 'r3'])

    multi.vm.$emit('update:modelValue', ['r4'])
    await flushPromises()
    expect(multi.props('modelValue')).toEqual(['r1', 'r2', 'r3', 'r4'])
  })

  it('shows readable role names and one dropdown per selected role', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const multi = wrapper.findAllComponents({ name: 'MultiSelect' })[0]
    expect((multi.vm.$attrs.options as { label: string }[]).map((o) => o.label)).toContain(
      'Assistant Treasurer',
    )
    multi.vm.$emit('update:modelValue', ['r1', 'r2', 'r3', 'r4'])
    await flushPromises()
    expect(wrapper.findAll('.stub-Select')).toHaveLength(4)
    expect(wrapper.findAll('.float-label label').map((l) => l.text())).toContain(
      'Assistant Treasurer *',
    )
    multi.vm.$emit('update:modelValue', ['r1', 'r2', 'r3'])
    await flushPromises()
    expect(wrapper.findAll('.stub-Select')).toHaveLength(3)
  })

  it('auto-fills the read-only Committee Year from the dates', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const pickers = wrapper.findAllComponents({ name: 'DatePicker' })
    pickers[0].vm.$emit('update:modelValue', new Date(2026, 3, 1))
    pickers[1].vm.$emit('update:modelValue', new Date(2027, 2, 31))
    await flushPromises()
    expect(wrapper.findComponent({ name: 'InputText' }).props('modelValue')).toBe('2026-2027')
  })

  it('shows date errors immediately, before submitting', async () => {
    const wrapper = mountForm()
    await flushPromises()
    expect(wrapper.text()).not.toContain('End year must be')
    const pickers = wrapper.findAllComponents({ name: 'DatePicker' })
    pickers[0].vm.$emit('update:modelValue', new Date(year, 3, 1))
    pickers[1].vm.$emit('update:modelValue', new Date(year + 2, 3, 1))
    await flushPromises()
    await new Promise((r) => setTimeout(r, 50))
    await flushPromises()
    expect(wrapper.text()).toContain('Committee period cannot be more than 1 year')
    expect(state.addCommittee).not.toHaveBeenCalled()
  })

  it('shows Status on create (inactive by default) and on edit, enabled for inactive committees', async () => {
    const create = mountForm()
    await flushPromises()
    expect(create.find('label[for="committee-status"]').text()).toBe('Status')
    expect(create.findComponent({ name: 'ToggleSwitch' }).props('modelValue')).toBe(false)

    const inactive = mountForm({
      id: 'c2',
      year: '2024-2025',
      startDate: '01-04-2024',
      endDate: '01-04-2025',
      isActive: false,
      coreMembers: [],
      executiveMembers: [],
    })
    await flushPromises()
    expect(inactive.find('label[for="committee-status"]').text()).toBe('Status')
    expect(inactive.find('.stub-ToggleSwitch').attributes('data-disabled')).not.toBe('true')
  })

  it('preselects core roles in edit mode', async () => {
    const wrapper = mountForm({
      id: 'c1',
      year: '2026-2027',
      startDate: '01-04-2026',
      endDate: '01-04-2027',
      isActive: false,
      coreMembers: [
        { roleId: 'r1', userId: 'u1' },
        { roleId: 'r4', userId: 'u2' },
      ],
      executiveMembers: [],
    })
    await flushPromises()
    // Saved roles plus the missing mandatory Secretary and Treasurer
    expect(wrapper.findAll('.stub-Select')).toHaveLength(4)
  })
})

const fillValid = async (wrapper: ReturnType<typeof mountForm>, roleIds = ['r1', 'r2', 'r3']) => {
  const pickers = wrapper.findAllComponents({ name: 'DatePicker' })
  pickers[0].vm.$emit('update:modelValue', new Date(year, 3, 1))
  pickers[1].vm.$emit('update:modelValue', new Date(year + 1, 3, 1))
  const multis = wrapper.findAllComponents({ name: 'MultiSelect' })
  multis[0].vm.$emit('update:modelValue', roleIds)
  await flushPromises()
  wrapper
    .findAllComponents({ name: 'Select' })
    .forEach((s, i) => s.vm.$emit('update:modelValue', `u${i + 1}`))
  multis[1].vm.$emit('update:modelValue', ['u5'])
  await flushPromises()
}
const submit = async (wrapper: ReturnType<typeof mountForm>) => {
  await (wrapper.vm as unknown as { onSubmit: () => Promise<void> }).onSubmit()
  await flushPromises()
}

describe('CommitteeForm submit payload', () => {
  it('derives the year and creates active when toggled on and no committee is active', async () => {
    state.addCommittee.mockResolvedValue({ data: { id: 'new' } })
    const wrapper = mountForm()
    await flushPromises()
    await fillValid(wrapper)
    wrapper.findComponent({ name: 'ToggleSwitch' }).vm.$emit('update:modelValue', true)
    await flushPromises()
    await submit(wrapper)

    expect(state.addCommittee).toHaveBeenCalledTimes(1)
    expect(state.addCommittee.mock.calls[0][0]).toEqual({
      id: '',
      year: `${year}-${year + 1}`,
      startDate: `01-04-${year}`,
      endDate: `01-04-${year + 1}`,
      isActive: true,
      coreMembers: [
        { roleId: 'r1', userId: 'u1' },
        { roleId: 'r2', userId: 'u2' },
        { roleId: 'r3', userId: 'u3' },
      ],
      executiveMembers: [{ userId: 'u5', roleId: 'r5' }],
    })
  })

  it('creates as inactive without asking for confirmation when an active committee exists', async () => {
    state.addCommittee.mockResolvedValue({ data: { id: 'new' } })
    const wrapper = mountForm(null, { hasActiveCommittee: true })
    await flushPromises()
    await fillValid(wrapper)
    await submit(wrapper)
    await flushPromises()
    expect(wrapper.find('.confirm-dialog').exists()).toBe(false)
    expect(state.addCommittee).toHaveBeenCalledTimes(1)
    expect(state.addCommittee.mock.calls[0][0].isActive).toBe(false)
  })

  it('blocks creating an active committee when another committee is active', async () => {
    const wrapper = mountForm(null, { hasActiveCommittee: true })
    await flushPromises()
    await fillValid(wrapper)
    wrapper.findComponent({ name: 'ToggleSwitch' }).vm.$emit('update:modelValue', true)
    await flushPromises()
    await submit(wrapper)
    expect(state.addCommittee).not.toHaveBeenCalled()
  })

  it('requires a user for each mandatory role', async () => {
    const w2 = mountForm()
    await flushPromises()
    await fillValid(w2)
    w2.findAllComponents({ name: 'Select' })[2].vm.$emit('update:modelValue', undefined)
    await flushPromises()
    await submit(w2)
    expect(state.addCommittee).not.toHaveBeenCalled()
    expect(w2.text()).toContain('This field is required')
    expect(w2.text()).not.toContain('Select at least 3 core members')
  })

  it('flags overlapping periods on the date fields', async () => {
    const wrapper = mountForm(null, {
      otherPeriods: [{ startDate: new Date(year, 0, 1), endDate: new Date(year + 2, 0, 1) }],
    })
    await flushPromises()
    await fillValid(wrapper)
    await submit(wrapper)
    expect(state.addCommittee).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('overlaps')
  })

  it('blocks saving an active status when another committee is active', async () => {
    const wrapper = mountForm(
      {
        id: 'c1',
        year: '2026-2027',
        startDate: '01-04-2026',
        endDate: '01-04-2027',
        isActive: false,
        coreMembers: [
          { roleId: 'r1', userId: 'u1' },
          { roleId: 'r2', userId: 'u2' },
          { roleId: 'r3', userId: 'u3' },
        ],
        executiveMembers: [{ roleId: 'r5', userId: 'u5' }],
      },
      { hasActiveCommittee: true },
    )
    await flushPromises()
    wrapper.findComponent({ name: 'ToggleSwitch' }).vm.$emit('update:modelValue', true)
    await flushPromises()
    await submit(wrapper)
    expect(state.handleEdit).not.toHaveBeenCalled()
  })

  it('edits both dates of an active committee, and locks both while it is inactive', async () => {
    state.handleEdit.mockResolvedValue({ id: 'c1' })
    const wrapper = mountForm({
      id: 'c1',
      year: '2026-2027',
      startDate: '01-04-2026',
      endDate: '01-04-2027',
      isActive: true,
      coreMembers: ['1', '2', '3'].map((n) => ({ roleId: `r${n}`, userId: `u${n}` })),
      executiveMembers: [{ roleId: 'r5', userId: 'u5' }],
    })
    await flushPromises()
    const pickers = () => wrapper.findAllComponents({ name: 'DatePicker' })
    const locked = () => pickers().map((picker) => picker.props('disabled'))
    expect(locked()).toEqual([false, false])

    pickers()[0].vm.$emit('update:modelValue', new Date(2026, 4, 1))
    pickers()[1].vm.$emit('update:modelValue', new Date(2027, 4, 1))
    await flushPromises()
    await submit(wrapper)
    expect(state.handleEdit.mock.calls[0][0]).toMatchObject({
      startDate: '01-05-2026',
      endDate: '01-05-2027',
    })

    wrapper.findComponent({ name: 'ToggleSwitch' }).vm.$emit('update:modelValue', false)
    await flushPromises()
    expect(locked()).toEqual([true, true])
  })

  it('submits the edit payload with the derived year', async () => {
    state.handleEdit.mockResolvedValue({ id: 'c1' })
    const wrapper = mountForm({
      id: 'c1',
      year: '2026-2027',
      startDate: '01-04-2026',
      endDate: '01-04-2027',
      isActive: true,
      coreMembers: [
        { roleId: 'r1', userId: 'u1' },
        { roleId: 'r2', userId: 'u2' },
        { roleId: 'r3', userId: 'u3' },
      ],
      executiveMembers: [{ roleId: 'r5', userId: 'u5' }],
    })
    await flushPromises()
    wrapper
      .findAllComponents({ name: 'DatePicker' })[1]
      .vm.$emit('update:modelValue', new Date(2027, 3, 1))
    await flushPromises()
    await submit(wrapper)

    expect(state.handleEdit).toHaveBeenCalledTimes(1)
    expect(state.handleEdit.mock.calls[0][0]).toMatchObject({
      id: 'c1',
      year: '2026-2027',
      endDate: '01-04-2027',
      isActive: true,
    })
  })
})

describe('CommitteeForm mandatory role chips', () => {
  it('has no remove button on the President, Secretary and Treasurer chips', async () => {
    const wrapper = mountForm(
      null,
      {},
      {
        Chip: {
          name: 'Chip',
          props: ['label', 'removable'],
          template: '<span class="chip" :data-removable="String(removable)">{{ label }}</span>',
        },
        MultiSelect: {
          name: 'MultiSelect',
          props: ['modelValue'],
          template:
            '<div><template v-for="v in modelValue ?? []" :key="v"><slot name="chip" :value="v" :removeCallback="() => {}" /></template></div>',
        },
      },
    )
    await flushPromises()
    const multi = wrapper.findAllComponents({ name: 'MultiSelect' })[0]
    multi.vm.$emit('update:modelValue', ['r1', 'r2', 'r3', 'r4'])
    await flushPromises()

    const chips = Object.fromEntries(
      wrapper.findAll('.chip').map((c) => [c.text(), c.attributes('data-removable')]),
    )
    expect(chips).toEqual({
      President: 'false',
      Secretary: 'false',
      Treasurer: 'false',
      'Assistant Treasurer': 'true',
    })
  })
})
