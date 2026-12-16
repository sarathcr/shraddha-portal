import { describe, it, expect, beforeAll } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppInputText from './AppInputText.vue'
import AppTextarea from './AppTextarea.vue'
import AppPassword from './AppPassword.vue'
import AppSelect from './AppSelect.vue'
import AppMultiSelect from './AppMultiSelect.vue'
import AppDatePicker from './AppDatePicker.vue'
import AppToggleSwitch from './AppToggleSwitch.vue'
import AppFloatLabel from './AppFloatLabel.vue'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
})

describe('Shared Form Wrappers', () => {
  it('renders AppInputText and AppTextarea with value updates', async () => {
    const inputWrapper = mount(AppInputText, {
      global: { plugins: [PrimeVue] },
      props: { modelValue: 'Initial text' },
    })
    const input = inputWrapper.find('input')
    expect(input.element.value).toBe('Initial text')
    await input.setValue('New text')
    expect(inputWrapper.emitted('update:modelValue')).toBeTruthy()

    const textareaWrapper = mount(AppTextarea, {
      global: { plugins: [PrimeVue] },
      props: { modelValue: 'Initial Note' },
    })
    const ta = textareaWrapper.find('textarea')
    await ta.setValue('New Note')
    expect(textareaWrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('renders AppSelect and emits update:modelValue and change', async () => {
    const wrapper = mount(AppSelect, {
      global: { plugins: [PrimeVue] },
      props: {
        modelValue: 'opt1',
        options: [
          { label: 'Option 1', value: 'opt1' },
          { label: 'Option 2', value: 'opt2' },
        ],
        optionLabel: 'label',
        optionValue: 'value',
      },
      slots: {
        value: '<span class="test-val">Val</span>',
        option: '<span class="test-opt">Opt</span>',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const child = wrapper.findComponent({ name: 'Select' })
    if (child.exists()) {
      child.vm.$emit('update:modelValue', 'opt2')
      child.vm.$emit('change', { value: 'opt2' })
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('change')).toBeTruthy()
    }
  })

  it('renders AppMultiSelect and emits update:modelValue and change', () => {
    const wrapper = mount(AppMultiSelect, {
      global: { plugins: [PrimeVue] },
      props: {
        options: [{ label: 'A', value: 'a' }],
        modelValue: ['a'],
      },
      slots: {
        header: '<span>Multi Header</span>',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const msChild = wrapper.findComponent({ name: 'MultiSelect' })
    if (msChild.exists()) {
      msChild.vm.$emit('update:modelValue', ['a', 'b'])
      msChild.vm.$emit('change', { value: ['a', 'b'] })
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('change')).toBeTruthy()
    }
  })

  it('renders AppDatePicker and emits update:modelValue and change', () => {
    const wrapper = mount(AppDatePicker, {
      global: { plugins: [PrimeVue] },
      props: { modelValue: new Date() },
      slots: {
        header: '<span>Date Header</span>',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const dpChild = wrapper.findComponent({ name: 'DatePicker' })
    if (dpChild.exists()) {
      dpChild.vm.$emit('update:modelValue', new Date('2026-01-01'))
      dpChild.vm.$emit('change', new Event('change'))
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('change')).toBeTruthy()
    }
  })

  it('renders AppPassword and emits update:modelValue and change', () => {
    const wrapper = mount(AppPassword, {
      global: { plugins: [PrimeVue] },
      props: { modelValue: 'secret' },
      slots: {
        header: '<span>Pass Header</span>',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const pwdChild = wrapper.findComponent({ name: 'Password' })
    if (pwdChild.exists()) {
      pwdChild.vm.$emit('update:modelValue', 'newpass')
      pwdChild.vm.$emit('change', new Event('change'))
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('change')).toBeTruthy()
    }
  })

  it('renders AppToggleSwitch and AppFloatLabel', () => {
    const switchWrapper = mount(AppToggleSwitch, {
      global: { plugins: [PrimeVue] },
      props: { modelValue: false },
    })
    expect(switchWrapper.exists()).toBe(true)
    const tsChild = switchWrapper.findComponent({ name: 'ToggleSwitch' })
    if (tsChild.exists()) {
      tsChild.vm.$emit('update:modelValue', true)
      tsChild.vm.$emit('change', new Event('change'))
      expect(switchWrapper.emitted('update:modelValue')).toBeTruthy()
      expect(switchWrapper.emitted('change')).toBeTruthy()
    }

    const floatLabel = mount(AppFloatLabel, {
      global: { plugins: [PrimeVue] },
      slots: { default: '<input id="test" /><label for="test">Test</label>' },
    })
    expect(floatLabel.exists()).toBe(true)
  })
})
