import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Select from 'primevue/select'
import MultiSelect from 'primevue/multiselect'
import DatePicker from 'primevue/datepicker'
import AdvancedFilterField from './AdvancedFilterField.vue'
import AppInputText from './AppInputText.vue'
import AppSelect from './AppSelect.vue'
import AppMultiSelect from './AppMultiSelect.vue'
import AppDatePicker from './AppDatePicker.vue'
import type { FilterFieldConfig, FilterValue } from '@/shared/types/advancedFilter.types'

const OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
]

const mountField = (field: FilterFieldConfig, modelValue: FilterValue = null) =>
  mount(AdvancedFilterField, {
    props: { field, modelValue },
    global: { plugins: [PrimeVue] },
  })

beforeAll(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
})

describe('AdvancedFilterField', () => {
  it('renders a text input linked to its label, with the placeholder', async () => {
    const wrapper = mountField({
      key: 'name',
      type: 'text',
      label: 'Name',
      placeholder: 'Search by name',
    })
    expect(wrapper.findComponent(AppInputText).exists()).toBe(true)
    const input = wrapper.get('input')
    expect(input.attributes('id')).toBe('adv-filter-name')
    expect(input.attributes('placeholder')).toBe('Search by name')
    const label = wrapper.get('label')
    expect(label.attributes('for')).toBe('adv-filter-name')
    expect(label.text()).toBe('Name')
    expect(label.classes()).toContain('text-role-label')
    await input.setValue('Asha')
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual(['Asha'])
  })

  it('renders a select with showClear and inputId forwarded through $attrs', async () => {
    const wrapper = mountField(
      { key: 'status', type: 'select', label: 'Status', options: OPTIONS },
      'inactive',
    )
    expect(wrapper.findComponent(AppSelect).exists()).toBe(true)
    const select = wrapper.findComponent(Select)
    expect(select.props('showClear')).toBe(true)
    expect(select.props('inputId')).toBe('adv-filter-status')
    expect(select.props('optionLabel')).toBe('label')
    expect(select.props('optionValue')).toBe('value')
    expect(wrapper.find('#adv-filter-status').exists()).toBe(true)
    expect(wrapper.get('label').attributes('for')).toBe('adv-filter-status')
    // The clear icon sets the value back to null
    select.vm.$emit('update:modelValue', undefined)
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([null])
  })

  it('renders a multiselect with the panel filter and custom option keys', () => {
    const wrapper = mountField({
      key: 'roles',
      type: 'multiselect',
      label: 'Roles',
      options: OPTIONS,
      filterable: true,
      optionLabel: 'name',
      optionValue: 'id',
    })
    expect(wrapper.findComponent(AppMultiSelect).exists()).toBe(true)
    const multi = wrapper.findComponent(MultiSelect)
    expect(multi.props('filter')).toBe(true)
    expect(multi.props('inputId')).toBe('adv-filter-roles')
    expect(multi.props('optionLabel')).toBe('name')
    expect(multi.props('optionValue')).toBe('id')
  })

  it('renders a single date picker with min/max dates and the default format', () => {
    const minDate = new Date(2026, 0, 1)
    const maxDate = new Date(2026, 10, 24)
    const wrapper = mountField({
      key: 'since',
      type: 'date',
      label: 'Active since',
      placeholder: 'Pick a day',
      minDate,
      maxDate,
    })
    expect(wrapper.findComponent(AppDatePicker).exists()).toBe(true)
    const picker = wrapper.findComponent(DatePicker)
    expect(picker.props('selectionMode')).toBe('single')
    expect(picker.props('minDate')).toBe(minDate)
    expect(picker.props('maxDate')).toBe(maxDate)
    expect(picker.props('dateFormat')).toBe('dd/mm/yy')
    expect(picker.props('inputId')).toBe('adv-filter-since')
    expect(wrapper.get('#adv-filter-since').attributes('placeholder')).toBe('Pick a day')
  })

  it('renders a range date picker with a custom format', () => {
    const wrapper = mountField({
      key: 'joined',
      type: 'daterange',
      label: 'Joined',
      dateFormat: 'yy-mm-dd',
    })
    const picker = wrapper.findComponent(DatePicker)
    expect(picker.props('selectionMode')).toBe('range')
    expect(picker.props('dateFormat')).toBe('yy-mm-dd')
  })

  it('renders a combined date-time picker', () => {
    const wrapper = mountField({
      key: 'startDateTime',
      type: 'datetime',
      label: 'Start Date & Time',
      dateFormat: 'dd/mm/yy',
    })
    const picker = wrapper.findComponent(DatePicker)
    expect(picker.props('selectionMode')).toBe('single')
    expect(picker.props('showTime')).toBe(true)
    expect(picker.props('hourFormat')).toBe('24')
    expect(wrapper.get('label').text()).toBe('Start Date & Time')
  })

  it('spans two columns only when colSpan is 2', () => {
    const wide = mountField({ key: 'a', type: 'text', label: 'A', colSpan: 2 })
    expect(wide.get('[data-testid="advanced-filter-field"]').classes()).toContain(
      '@min-[40rem]:col-span-2',
    )
    const narrow = mountField({ key: 'b', type: 'text', label: 'B' })
    expect(narrow.get('[data-testid="advanced-filter-field"]').classes()).not.toContain(
      '@min-[40rem]:col-span-2',
    )
  })

  it('disables the control when the field is disabled', () => {
    const wrapper = mountField({ key: 'name', type: 'text', label: 'Name', disabled: true })
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
  })
})
