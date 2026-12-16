import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EventDetailView from './EventDetailView.vue'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { Permission } from '@/core/permissions/permission.types'
import { frontendAccessControlModules } from '@/mocks/fixtures/frontendAccessControl.fixture'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'event-1' } }),
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/modules/events/services/event.services', () => ({
  getEventById: vi.fn(async () => ({
    succeeded: true,
    data: { id: 'event-1', name: 'Annual Gathering', status: 'Scheduled', committeeId: 'c1' },
  })),
  deleteEvent: vi.fn(),
  getEventGallery: vi.fn(async () => ({ succeeded: true, data: [] })),
  uploadEventGallery: vi.fn(),
  deleteEventGalleryImages: vi.fn(),
  getCommitteeList: vi.fn(async () => []),
}))
vi.mock('@/shared/composables/useHistory', () => ({
  useHistory: () => ({
    historyData: ref([]),
    loading: ref(false),
    error: ref(null),
    loadHistory: vi.fn(),
    historyDrawerVisible: ref(false),
  }),
}))
vi.mock('@/shared/constants', () => ({
  approvalApi: { get: vi.fn(async () => ({ data: { succeeded: true, data: [] } })) },
}))

const grantEvents = (...permissions: Permission[]): void =>
  usePermissionStore().setPermissions([
    { role: 'Member', moduleId: '3', module: 'Events', permissions },
  ])

const mountView = () =>
  mount(EventDetailView, {
    global: {
      stubs: {
        PageLayout: { template: '<main><slot name="actions" /><slot /></main>' },
        AppButton: { props: ['label'], template: '<button>{{ label }}</button>' },
        AppTabs: true,
        AppTabList: true,
        AppTabPanels: true,
        AppTabPanel: true,
        SectionCard: true,
        AppBadge: true,
        AppAlert: true,
        DetailViewSkeleton: true,
        ConfirmDialog: true,
        HistoryTimeline: true,
        NoData: true,
        RichTextContent: true,
        AppCheckbox: true,
        AppDialog: true,
        EventGalleryPanel: true,
      },
    },
  })

describe('EventDetailView live permission refresh', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    usePermissionStore().setAvailableModules(frontendAccessControlModules)
  })

  it('shows Edit once Update is granted, without remounting', async () => {
    grantEvents('READ')
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="edit-event-btn"]').exists()).toBe(false)

    grantEvents('READ', 'UPDATE')
    await flushPromises()

    expect(wrapper.find('[data-testid="edit-event-btn"]').exists()).toBe(true)
  })

  it('hides Delete once Delete is revoked, and keeps Edit', async () => {
    grantEvents('READ', 'UPDATE', 'DELETE')
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="delete-event-btn"]').exists()).toBe(true)

    grantEvents('READ', 'UPDATE')
    await flushPromises()

    expect(wrapper.find('[data-testid="delete-event-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="edit-event-btn"]').exists()).toBe(true)
  })
})
