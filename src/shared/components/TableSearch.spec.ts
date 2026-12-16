import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import TableSearch from './TableSearch.vue'
import AppButton from './AppButton.vue'

describe('TableSearch Component', () => {
  it('renders with placeholder and modelValue', () => {
    const wrapper = mount(TableSearch, {
      global: { plugins: [PrimeVue] },
      props: {
        modelValue: 'search term',
        inputId: 'search-id',
        placeholder: 'Search items...',
      },
    })
    expect(wrapper.exists()).toBe(true)
    const input = wrapper.find('input')
    expect(input.element.value).toBe('search term')
  })

  it('emits update:modelValue on input change', async () => {
    const wrapper = mount(TableSearch, {
      global: { plugins: [PrimeVue] },
      props: {
        modelValue: '',
        inputId: 'search-id',
      },
    })
    const input = wrapper.find('input')
    await input.setValue('new text')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['new text'])
  })

  it('emits the trimmed query on form submit, and the button submits the form', async () => {
    const wrapper = mount(TableSearch, {
      global: { plugins: [PrimeVue] },
      props: {
        modelValue: ' query ',
        inputId: 'search-id',
        buttonLabel: 'Filter',
      },
    })
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('search')).toEqual([['query']])

    const button = wrapper.findComponent(AppButton)
    expect(button.attributes('type')).toBe('submit')
  })
})
