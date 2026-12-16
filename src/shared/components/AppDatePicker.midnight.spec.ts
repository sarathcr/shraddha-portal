import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppDatePicker from './AppDatePicker.vue'
import { MidnightDatePicker } from './midnightDatePicker'

let wrapper: VueWrapper

vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}))

const render = () =>
  mount(AppDatePicker, {
    props: { modelValue: null, showTime: true, hourFormat: '12', defaultMidnight: true },
    global: { plugins: [PrimeVue] },
  })

const pickDate = () => {
  const picker = wrapper.findComponent(MidnightDatePicker)
  ;(picker.vm as unknown as { selectDate: (meta: object) => void }).selectDate({
    year: 2026,
    month: 11,
    day: 12,
  })
  return picker.emitted('update:modelValue')!.at(-1)![0] as Date
}

describe('AppDatePicker defaultMidnight', () => {
  afterEach(() => wrapper.unmount())

  it('gives a newly picked date the time 00:00:00', () => {
    wrapper = render()
    expect(pickDate()).toEqual(new Date(2026, 11, 12, 0, 0, 0))
  })

  it('returns to 00:00:00 after the value is cleared', async () => {
    wrapper = render()
    await wrapper.setProps({ modelValue: new Date(2026, 11, 5, 17, 45) })
    await wrapper.setProps({ modelValue: null })
    expect(pickDate()).toEqual(new Date(2026, 11, 12, 0, 0, 0))
  })

  it('keeps the time of an existing value', async () => {
    wrapper = render()
    await wrapper.setProps({ modelValue: new Date(2026, 11, 5, 17, 45) })
    expect(pickDate()).toEqual(new Date(2026, 11, 12, 17, 45))
  })

  it('shows midnight as 00:00 AM, and other times on the 12-hour clock', async () => {
    wrapper = render()
    const input = () => wrapper.find('input').element.value
    await wrapper.setProps({ modelValue: new Date(2026, 11, 5) })
    expect(input()).toContain('00:00 am')
    await wrapper.setProps({ modelValue: new Date(2026, 11, 5, 12, 0) })
    expect(input()).toContain('12:00 pm')
    await wrapper.setProps({ modelValue: new Date(2026, 11, 5, 17, 45) })
    expect(input()).toContain('05:45 pm')
  })

  it('reads 00:00 AM back as midnight', () => {
    wrapper = render()
    const picker = wrapper.findComponent(MidnightDatePicker).vm as unknown as {
      parseValue: (text: string) => Date
    }
    const midnight = new Date(2026, 11, 5)
    const text = (picker as unknown as { formatDateTime: (date: Date) => string }).formatDateTime(
      midnight,
    )
    expect(picker.parseValue(text)).toEqual(midnight)
  })
})
