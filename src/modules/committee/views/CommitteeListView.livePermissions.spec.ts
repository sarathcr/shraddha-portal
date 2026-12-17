import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CommitteeListView from './CommitteeListView.vue'
import CommitteeAccordionItem from '../components/CommitteeAccordionItem.vue'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { Permission } from '@/core/permissions/permission.types'
import { frontendAccessControlModules } from '@/mocks/fixtures/frontendAccessControl.fixture'

vi.mock('../composables/useCommitte', () => ({
  useCommittee: () => ({
    isLoading: ref(false),
    committee: ref([
      {
        id: 'c1',
        year: '2025',
        startDate: '2025-01-01',
        endDate: '2025-12-31',
        coreMembers: [],
        executiveMembers: [],
        isActive: true,
      },
    ]),
    fetchInitialData: vi.fn(),
    loadCommittees: vi.fn(),
    handleDelete: vi.fn(),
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
vi.mock('../composables/useCommitteeEligibility', () => ({
  useCommitteeEligibility: () => ({
    isEligible: ref(true),
    eligibilityMessages: ref([]),
  }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

const grantCommittee = (...permissions: Permission[]): void =>
  usePermissionStore().setPermissions([
    { role: 'Member', moduleId: '4', module: 'Committee', permissions },
  ])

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
        InputText: true,
        AppButton: { props: ['label'], template: '<button>{{ label }}</button>' },
      },
    },
  })

describe('CommitteeListView live permission refresh', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    usePermissionStore().setAvailableModules(frontendAccessControlModules)
  })

  it('shows New Committee once Create is granted, without remounting', async () => {
    grantCommittee('READ')
    const wrapper = mountView()
    expect(wrapper.text()).not.toContain('New Committee')

    grantCommittee('READ', 'CREATE')
    await flushPromises()

    expect(wrapper.text()).toContain('New Committee')
  })

  it('withdraws the delete action once Delete is revoked, keeping the list', async () => {
    grantCommittee('READ', 'DELETE')
    const wrapper = mountView()
    expect(wrapper.findComponent(CommitteeAccordionItem).props('canDelete')).toBe(true)

    grantCommittee('READ')
    await flushPromises()

    expect(wrapper.findComponent(CommitteeAccordionItem).props('canDelete')).toBe(false)
    expect(wrapper.findAll('article')).toHaveLength(1)
  })
})
