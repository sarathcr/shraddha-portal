import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CommitteeListView from './CommitteeListView.vue'
import CommitteeAccordionItem from '../components/CommitteeAccordionItem.vue'
import { fetchRoles, fetchUsers } from '../services/committee.services'
import { committeeEligibilityScenarios } from '@/mocks/fixtures/committeeEligibility.fixture'

const state = vi.hoisted(() => ({ create: true }))

vi.mock('../services/committee.services', () => ({ fetchRoles: vi.fn(), fetchUsers: vi.fn() }))
vi.mock('../composables/useCommitte', () => ({
  useCommittee: () => ({
    isLoading: ref(false),
    committee: ref([{ id: 'c1', year: '2025', coreMembers: [], executiveMembers: [] }]),
    fetchInitialData: vi.fn(),
    loadCommittees: vi.fn(),
    handleDelete: vi.fn(),
  }),
}))
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({
    canCreate: ref(state.create),
    canUpdate: ref(true),
    canDelete: ref(true),
    canRead: ref(true),
  }),
}))
vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyDrawerVisible: ref(false),
    historyData: ref([]),
    loading: ref(false),
    error: ref(null),
    historySubject: ref(null),
    loadHistory: vi.fn(),
  }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

type Name = 'all-met' | 'missing-role' | 'too-few-members' | 'both'

const mountWith = async (name: Name) => {
  const { roles, users } = committeeEligibilityScenarios[name]
  vi.mocked(fetchRoles).mockResolvedValue({ succeeded: true, data: roles } as never)
  vi.mocked(fetchUsers).mockResolvedValue({ succeeded: true, data: users } as never)
  const wrapper = mount(CommitteeListView, {
    global: {
      stubs: {
        Dialog: {
          props: ['visible', 'header'],
          template: '<div v-if="visible" class="dialog">{{ header }}</div>',
        },
        CommitteeForm: true,
        ConfirmDialog: true,
        ConfirmPopup: true,
        Toast: true,
        HistoryDrawer: true,
        ToggleSwitch: true,
        InputText: true,
        AppButton: { props: ['label'], template: '<button>{{ label }}</button>' },
      },
    },
  })
  await flushPromises()
  return wrapper
}
type Wrapper = Awaited<ReturnType<typeof mountWith>>
const newButton = (wrapper: Wrapper) =>
  wrapper.findAll('button').find((b) => b.text() === 'New Committee')
const notes = (wrapper: Wrapper) =>
  wrapper.findAll('[data-testid="committee-eligibility-note"]').map((n) => n.text())
const MISSING = 'Committee cannot be created since the Treasurer role is missing.'
const TOO_FEW = 'At least 4 eligible members are required to create a committee.'
const BOTH = `${MISSING} At least 4 eligible members are also required.`

describe('CommitteeListView creation eligibility', () => {
  beforeEach(() => {
    state.create = true
    vi.clearAllMocks()
  })

  it('enables New Committee with no message when all requirements are met', async () => {
    const wrapper = await mountWith('all-met')
    expect(newButton(wrapper)?.attributes('disabled')).toBeUndefined()
    expect(notes(wrapper)).toEqual([])
  })

  it.each([
    ['missing-role', [MISSING]],
    ['too-few-members', [TOO_FEW]],
    ['both', [BOTH]],
  ] as const)('disables New Committee and explains %s', async (name, messages) => {
    const wrapper = await mountWith(name)
    expect(newButton(wrapper)?.attributes('disabled')).toBeDefined()
    expect(notes(wrapper)).toEqual(messages)
    await newButton(wrapper)?.trigger('click')
    expect(wrapper.find('.dialog').exists()).toBe(false)
  })

  it('shows neither button nor message without create permission', async () => {
    state.create = false
    const wrapper = await mountWith('both')
    expect(newButton(wrapper)).toBeUndefined()
    expect(notes(wrapper)).toEqual([])
    expect(fetchRoles).not.toHaveBeenCalled()
  })

  it('still opens the Edit dialog while creation is blocked', async () => {
    const wrapper = await mountWith('both')
    const item = wrapper.findComponent(CommitteeAccordionItem)
    item.vm.$emit('edit', item.props('committee'))
    await flushPromises()
    expect(wrapper.find('.dialog').text()).toContain('Edit Committee')
  })
})
