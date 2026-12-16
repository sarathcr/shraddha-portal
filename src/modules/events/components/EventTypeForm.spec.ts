import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EventTypeForm from './EventTypeForm.vue'

const state = vi.hoisted(() => ({
  addEventType: vi.fn(),
  handleeditEventType: vi.fn(),
}))

vi.mock('../composables/useEventType', () => ({
  useEventType: () => ({
    addEventType: state.addEventType,
    handleeditEventType: state.handleeditEventType,
  }),
}))

vi.mock('vee-validate', async () => {
  const { ref } = await import('vue')
  let initialValues: Record<string, unknown> = {}
  let fieldValues: Record<string, ReturnType<typeof ref>> = {}

  return {
    useForm: (options?: { initialValues?: Record<string, unknown> }) => {
      initialValues = { ...(options?.initialValues ?? {}) }
      fieldValues = {}
      const setValues = (values: Record<string, unknown>) => {
        for (const [key, value] of Object.entries(values)) {
          if (!fieldValues[key]) fieldValues[key] = ref(value)
          else fieldValues[key].value = value
        }
      }
      setValues(initialValues)

      return {
        handleSubmit: (callback: (values: Record<string, unknown>) => unknown) => async () => {
          const values = Object.fromEntries(
            Object.entries(fieldValues).map(([key, field]) => [key, field.value]),
          )
          if (typeof values.eventTypeName !== 'string' || !values.eventTypeName.trim()) return
          await callback(values)
        },
        errors: ref<Record<string, string>>({}),
        resetForm: () => setValues({ eventTypeName: '', description: '', isCustom: false }),
        setValues,
      }
    },
    useField: (name: string) => {
      if (!fieldValues[name]) fieldValues[name] = ref(initialValues[name] ?? '')
      return { value: fieldValues[name] }
    },
  }
})

const mountForm = (mode: 'create' | 'edit' = 'create') =>
  mount(EventTypeForm, {
    props: {
      mode,
      initialData:
        mode === 'edit'
          ? {
              id: 'event-type-1',
              name: 'Training Session',
              eventTypeName: 'Training Session',
              description: 'Training activity',
              isCustom: true,
            }
          : undefined,
    },
    global: {
      stubs: {
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppInputText: {
          name: 'AppInputText',
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        AppTextarea: {
          name: 'AppTextarea',
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        AppToggleSwitch: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<button type="button" class="toggle" @click="$emit(\'update:modelValue\', !modelValue)" />',
        },
        DialogFooter: {
          props: ['saveLoading', 'saveDisabled'],
          emits: ['cancel'],
          template:
            '<button type="submit" class="save" :disabled="saveDisabled">Save</button><button type="button" class="cancel" @click="$emit(\'cancel\')">Cancel</button>',
        },
      },
    },
  })

const settleForm = async (): Promise<void> => {
  await nextTick()
  await flushPromises()
  await new Promise((resolve) => setTimeout(resolve, 0))
}

beforeEach(() => {
  vi.clearAllMocks()
  state.addEventType.mockResolvedValue(true)
  state.handleeditEventType.mockResolvedValue(true)
})

describe('EventTypeForm', () => {
  it('blocks missing event type name', async () => {
    const wrapper = mountForm()
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(state.addEventType).not.toHaveBeenCalled()
  })

  it('shows the Approved Request note when enabled', async () => {
    const wrapper = mountForm()
    await wrapper.find('.toggle').trigger('click')

    expect(wrapper.text()).toContain(
      'An approved request must be selected when creating an event using this event type.',
    )
  })

  it('preloads and submits edit values', async () => {
    const wrapper = mountForm('edit')

    await (
      wrapper.vm as unknown as {
        setFormValues: (values: Record<string, unknown>) => Promise<void>
      }
    ).setFormValues({
      eventTypeName: 'Training Session',
      description: 'Training activity',
      isCustom: true,
    })
    await settleForm()
    await wrapper.find('form').trigger('submit')
    await settleForm()

    expect(state.handleeditEventType).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'event-type-1',
        eventTypeName: 'Training Session',
        isCustom: true,
      }),
    )
  })

  it('prevents duplicate create submissions', async () => {
    let finishCreate: (success: boolean) => void = () => {}
    state.addEventType.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        finishCreate = resolve
      }),
    )

    const wrapper = mountForm()
    await (
      wrapper.vm as unknown as {
        setFormValues: (values: Record<string, unknown>) => Promise<void>
      }
    ).setFormValues({
      eventTypeName: 'Sports',
      description: 'Sports activity',
      isCustom: false,
    })
    await settleForm()

    await wrapper.find('form').trigger('submit')
    await settleForm()
    await wrapper.find('form').trigger('submit')
    await settleForm()

    expect(state.addEventType).toHaveBeenCalledTimes(1)

    finishCreate(true)
    await flushPromises()
  })
})
