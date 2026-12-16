import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import EventCreateView from './EventCreateView.vue'

const state = vi.hoisted(() => ({
  onSubmit: vi.fn(),
  onCancel: vi.fn(),
  loadCommittees: vi.fn(),
}))

vi.mock('@/modules/events/composables/useEventCreate', () => ({
  useEventCreate: () => ({
    selectedCommitteeId: 'committee-1',
    loadCommittees: state.loadCommittees,
    isSubmitting: false,
    onSubmit: state.onSubmit,
    onCancel: state.onCancel,
  }),
}))

vi.mock('@/modules/events/components/EventForm.vue', () => ({
  default: {
    expose: () => ({ onSubmit: vi.fn() }),
    template: '<form data-testid="event-create-form" />',
  },
}))

describe('EventCreateView', () => {
  it('renders the dedicated create page and cancel action', async () => {
    const wrapper = mount(EventCreateView, {
      global: {
        stubs: {
          PageLayout: { template: '<main><slot name="actions" /><slot /></main>' },
          AppToast: true,
          AppButton: {
            props: ['label'],
            emits: ['click'],
            template: '<button @click="$emit(\'click\')">{{ label }}</button>',
          },
        },
      },
    })

    await flushPromises()
    expect(wrapper.find('[data-testid="event-create-form"]').exists()).toBe(true)
    await wrapper.find('[data-testid="cancel-event-create-btn"]').trigger('click')
    expect(state.onCancel).toHaveBeenCalled()
  })
})
