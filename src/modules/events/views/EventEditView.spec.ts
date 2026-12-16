import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import EventEditView from './EventEditView.vue'

const state = vi.hoisted(() => ({
  onSubmit: vi.fn(),
  onCancel: vi.fn(),
  loadEvent: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'event-1' } }),
}))

vi.mock('@/modules/events/composables/useEventEdit', () => ({
  useEventEdit: () => ({
    initialData: ref({
      id: 'event-1',
      name: 'Annual Gathering',
      committeeId: 'committee-1',
      eventTypeId: 'type-1',
      requestId: 'request-1',
      venue: 'Shraddha Hall',
      startDate: new Date(2026, 10, 26, 12, 37),
      endDate: new Date(2026, 10, 27, 12, 37),
      startTime: '12:37',
      endTime: '12:37',
      status: 'Scheduled',
    }),
    isLoading: ref(false),
    loadError: ref(null),
    isSubmitting: ref(false),
    loadEvent: state.loadEvent,
    onSubmit: state.onSubmit,
    onCancel: state.onCancel,
  }),
}))

vi.mock('@/modules/events/components/EventForm.vue', () => ({
  default: {
    expose: () => ({ onSubmit: vi.fn() }),
    template: '<form data-testid="event-edit-form" />',
  },
}))

describe('EventEditView', () => {
  it('renders the dedicated edit page and cancel action', async () => {
    const wrapper = mount(EventEditView, {
      global: {
        stubs: {
          PageLayout: { template: '<main><slot name="actions" /><slot /></main>' },
          AppToast: true,
          DetailViewSkeleton: true,
          AppAlert: true,
          AppButton: {
            props: ['label'],
            emits: ['click'],
            template: '<button @click="$emit(\'click\')">{{ label }}</button>',
          },
        },
      },
    })

    await flushPromises()
    expect(wrapper.find('[data-testid="event-edit-form"]').exists()).toBe(true)
    await wrapper.find('[data-testid="cancel-event-edit-btn"]').trigger('click')
    expect(state.onCancel).toHaveBeenCalled()
  })
})
