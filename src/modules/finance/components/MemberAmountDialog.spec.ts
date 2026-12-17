import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import MemberAmountDialog from './MemberAmountDialog.vue'

const DatePickerStub = defineComponent({
  props: ['modelValue', 'maxDate'],
  emits: ['update:modelValue'],
  setup: (props) => () =>
    h('span', {
      class: 'date',
      'data-value': (props.modelValue as Date | null)?.toDateString() ?? '',
    }),
})

const mountDialog = (props: Record<string, unknown> = {}) =>
  mount(MemberAmountDialog, {
    props: {
      mode: 'add',
      memberName: 'Ravi Kumar',
      defaultAmount: null,
      initialPaidOn: null,
      error: '',
      ...props,
    },
    global: {
      stubs: {
        AppDialog: {
          props: ['header'],
          template: '<div :data-header="header"><slot /><slot name="footer" /></div>',
        },
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppInputText: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: `<input class="amount" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />`,
        },
        AppDatePicker: DatePickerStub,
        DialogFooter: {
          template: `<button class="save" @click="$emit('submit')" />`,
          emits: ['submit'],
        },
      },
    },
  })

describe('MemberAmountDialog', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 2, 15, 9, 0) }))
  afterEach(() => vi.useRealTimers())

  it('adds with today as the default paid date', async () => {
    const wrapper = mountDialog()
    expect(wrapper.get('[data-header]').attributes('data-header')).toBe('Add Amount')
    expect(wrapper.text()).toContain('Ravi Kumar')
    expect(wrapper.get('.date').attributes('data-value')).toBe('Sun Mar 15 2026')
    await wrapper.get('.amount').setValue('500')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.emitted('save')![0]).toEqual([{ amount: 500, paidOn: '2026-03-15' }])
  })

  it('prefills the recorded amount and date when editing', async () => {
    const wrapper = mountDialog({ mode: 'edit', defaultAmount: 450.5, initialPaidOn: '2026-03-10' })
    expect(wrapper.get('[data-header]').attributes('data-header')).toBe('Edit Amount')
    expect((wrapper.get('.amount').element as HTMLInputElement).value).toBe('450.50')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.emitted('save')![0]).toEqual([{ amount: 450.5, paidOn: '2026-03-10' }])
  })

  it.each([
    ['', 'Enter a valid amount of 0 or more.'],
    ['-5', 'Enter a valid amount of 0 or more.'],
    ['abc', 'Enter a valid amount of 0 or more.'],
    ['10.123', 'Use at most 2 decimals.'],
  ])('rejects amount %j', async (value, message) => {
    const wrapper = mountDialog()
    await wrapper.get('.amount').setValue(value)
    await wrapper.get('.save').trigger('click')
    expect(wrapper.text()).toContain(message)
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('rejects an empty or future paid date and shows API errors', async () => {
    const wrapper = mountDialog({ error: 'Committee is inactive.' })
    expect(wrapper.text()).toContain('Committee is inactive.')
    await wrapper.get('.amount').setValue('100')
    wrapper.findComponent(DatePickerStub).vm.$emit('update:modelValue', null)
    await wrapper.get('.save').trigger('click')
    expect(wrapper.text()).toContain('Paid date is required.')
    wrapper.findComponent(DatePickerStub).vm.$emit('update:modelValue', new Date(2026, 2, 16))
    await wrapper.get('.save').trigger('click')
    expect(wrapper.text()).toContain('Paid date cannot be in the future.')
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('emits close when hidden, and resets when reopened', async () => {
    const wrapper = mountDialog({ mode: null })
    expect(wrapper.find('[data-header]').attributes('data-header')).toBe('Add Amount')
    await wrapper.setProps({ mode: 'edit', defaultAmount: 300, initialPaidOn: '2026-03-01' })
    expect((wrapper.get('.amount').element as HTMLInputElement).value).toBe('300.00')
    ;(wrapper.vm as unknown as { $: { setupState: { visible: boolean } } }).$.setupState.visible =
      false
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('prefills the default amount with 2 decimals, editable and validated', async () => {
    const wrapper = mountDialog({ defaultAmount: 500 })
    const input = wrapper.get<HTMLInputElement>('.amount')
    expect(input.element.value).toBe('500.00')
    await input.setValue('480')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ amount: 480 })
  })

  it('saves an amount of 0', async () => {
    const wrapper = mountDialog()
    await wrapper.get('.amount').setValue('0')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.text()).not.toContain('Enter a valid amount')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ amount: 0 })
  })

  it('leaves Amount empty without a default', () => {
    const wrapper = mountDialog({ defaultAmount: null })
    expect(wrapper.get<HTMLInputElement>('.amount').element.value).toBe('')
  })
})
