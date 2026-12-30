import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import CommitteeListView from './CommitteeListView.vue'
import type { Committee } from '../types/committee.types'

const mk = (id: string, year: string, name: string): Committee => ({
  id,
  year,
  startDate: `${year}-01-01`,
  endDate: `${year}-12-31`,
  coreMembers: [{ userId: id, userName: name }],
  executiveMembers: [],
  isActive: false,
})

const state = vi.hoisted(() => ({
  perms: { create: true, update: true, delete: true, read: true },
  loading: false,
  list: [] as unknown[],
  loadHistory: vi.fn(),
  fetchInitialData: vi.fn(),
  loadCommittees: vi.fn(),
}))

vi.mock('../composables/useCommitte', () => ({
  useCommittee: () => ({
    isLoading: ref(state.loading),
    committee: ref(state.list),
    fetchInitialData: state.fetchInitialData,
    loadCommittees: state.loadCommittees,
    handleDelete: vi.fn(),
  }),
}))
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: () => ({
    canCreate: ref(state.perms.create),
    canUpdate: ref(state.perms.update),
    canDelete: ref(state.perms.delete),
    canRead: ref(state.perms.read),
  }),
}))
vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyDrawerVisible: ref(false),
    historyData: ref([]),
    loading: ref(false),
    error: ref(null),
    historySubject: ref(null),
    loadHistory: state.loadHistory,
  }),
}))
vi.mock('../composables/useCommitteeEligibility', () => ({
  useCommitteeEligibility: () => ({
    isEligible: ref(true),
    eligibilityMessage: ref(''),
  }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

const mountView = () =>
  mount(CommitteeListView, {
    global: {
      stubs: {
        Dialog: true,
        ConfirmDialog: true,
        ConfirmPopup: true,
        Toast: true,
        HistoryDrawer: true,
        ToggleSwitch: true,
        InputText: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        AppButton: { props: ['label'], template: '<button>{{ label }}</button>' },
      },
    },
  })

describe('CommitteeListView', () => {
  beforeEach(() => {
    state.perms = { create: true, update: true, delete: true, read: true }
    state.loading = false
    state.list = [mk('c1', '2025', 'Anita Rao'), mk('c2', '2024', 'Ravi Shankar')]
    vi.clearAllMocks()
  })

  it('loads data on mount and shows New Committee without directory title or count', () => {
    const wrapper = mountView()
    expect(state.fetchInitialData).toHaveBeenCalled()
    expect(wrapper.text()).toContain('New Committee')
    expect(wrapper.text()).not.toContain('Committee Directory')
    expect(wrapper.text()).not.toContain('total')
  })

  it('hides New Committee without create permission', () => {
    state.perms.create = false
    expect(mountView().text()).not.toContain('New Committee')
  })

  it('lists committees collapsed, with the actions menu in each header', () => {
    const wrapper = mountView()
    expect(wrapper.findAll('article')).toHaveLength(2)
    expect(wrapper.find('button[title="Actions for committee 2025"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Anita Rao')
  })

  it('expands a row to reveal members', async () => {
    const wrapper = mountView()
    await wrapper.find('article button[aria-expanded]').trigger('click')
    expect(wrapper.text()).toContain('Anita Rao')
  })

  it('searches by year and by member name on submit, and restores on clear', async () => {
    const wrapper = mountView()
    const input = wrapper.find('input')
    const search = async (value: string): Promise<void> => {
      await input.setValue(value)
      await wrapper.find('form[role="search"]').trigger('submit')
    }
    await input.setValue('2024')
    expect(wrapper.findAll('article')).toHaveLength(2)
    await search('2024')
    expect(wrapper.findAll('article')).toHaveLength(1)
    expect(state.loadCommittees).toHaveBeenLastCalledWith('2024')
    await search('anita')
    expect(wrapper.findAll('article')).toHaveLength(1)
    expect(wrapper.text()).toContain('2025')
    await search('zzz')
    expect(wrapper.text()).toContain('No matching committees found')
    await search('')
    expect(wrapper.findAll('article')).toHaveLength(2)
  })

  it('shows all committees again as soon as the search field is cleared', async () => {
    const wrapper = mountView()
    const input = wrapper.find('input')
    await input.setValue('2024')
    await wrapper.find('form[role="search"]').trigger('submit')
    expect(wrapper.findAll('article')).toHaveLength(1)
    await input.setValue('')
    expect(state.loadCommittees).toHaveBeenLastCalledWith('')
    expect(wrapper.findAll('article')).toHaveLength(2)
  })

  it('hides the search when there are no committees', () => {
    state.list = []
    expect(mountView().find('form[role="search"]').exists()).toBe(false)
  })

  it('shows the empty and loading states', () => {
    state.list = []
    expect(mountView().text()).toContain('No records found')
    state.loading = true
    expect(mountView().text()).toContain('Loading committees')
  })
})

describe('CommitteeListView dialog footer', () => {
  beforeEach(() => {
    state.perms = { create: true, update: true, delete: true, read: true }
    state.loading = false
    state.list = [mk('c1', '2025', 'Anita Rao')]
    vi.clearAllMocks()
  })

  const mountWithDialog = () =>
    mount(CommitteeListView, {
      global: {
        stubs: {
          Dialog: {
            props: ['visible', 'header'],
            template:
              '<div v-if="visible" class="dialog"><h2>{{ header }}</h2><slot /><slot name="footer" /></div>',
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

  it('loads committee history with a summary subject', async () => {
    state.list = [
      {
        ...mk('c1', '2026', 'Arun'),
        startDate: '01/04/2026',
        endDate: '31/03/2027',
        executiveMembers: [{ userId: 'e1', userName: 'Sneha' }],
        isActive: true,
      },
    ]
    const wrapper = mountWithDialog()
    wrapper.findComponent({ name: 'CommitteeAccordionItem' }).vm.$emit('history', state.list[0])
    await Promise.resolve()
    expect(state.loadHistory).toHaveBeenCalledWith(
      'committee',
      'c1',
      expect.objectContaining({
        kind: 'committee',
        name: '2026',
        status: true,
        meta: [expect.stringContaining('–'), '1 core member', '1 executive member'],
      }),
    )
  })

  it('shows Create and Cancel actions when creating', async () => {
    const wrapper = mountWithDialog()
    const newButton = wrapper.findAll('button').find((b) => b.text() === 'New Committee')
    await newButton?.trigger('click')
    const dialog = wrapper.find('.dialog')
    expect(dialog.text()).toContain('Create Committee')
    const labels = dialog.findAll('button').map((b) => b.text())
    expect(labels).toEqual(['Cancel', 'Create'])
  })

  it('shows Save Changes and Cancel actions when editing', async () => {
    const wrapper = mountWithDialog()
    wrapper.findComponent({ name: 'CommitteeAccordionItem' }).vm.$emit('edit', state.list[0])
    await wrapper.vm.$nextTick()
    const dialog = wrapper.find('.dialog')
    expect(dialog.text()).toContain('Edit Committee')
    const labels = dialog.findAll('button').map((b) => b.text())
    expect(labels).toEqual(['Cancel', 'Save Changes'])
  })
})
