import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AdvancedFilterButton from './AdvancedFilterButton.vue'
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'

const fields: FilterFieldConfig[] = [
  { key: 'status', type: 'select', label: 'Status' },
  { key: 'roles', type: 'multiselect', label: 'Roles' },
  { key: 'type', type: 'select', label: 'Type', defaultValue: 'all' },
]

const mountButton = (modelValue: FilterValues, props: Record<string, unknown> = {}) =>
  mount(AdvancedFilterButton, {
    props: { fields, modelValue, ...props },
    global: { plugins: [PrimeVue] },
  })

describe('AdvancedFilterButton', () => {
  it('shows the active count, ignoring empty and default values', () => {
    const wrapper = mountButton({ status: 'active', roles: [], type: 'all' })
    expect(wrapper.get('[data-testid="advanced-filter-count"]').text()).toBe('1')
    expect(wrapper.get('button').attributes('aria-label')).toBe('Filters, 1 active')
    expect(wrapper.text()).toContain('Filters')
    expect(wrapper.find('.pi-filter').exists()).toBe(true)
  })

  it('hides the badge when no filter is active', () => {
    const wrapper = mountButton({ status: null, roles: null, type: 'all' })
    expect(wrapper.find('[data-testid="advanced-filter-count"]').exists()).toBe(false)
    expect(wrapper.get('button').attributes('aria-label')).toBe('Filters')
  })

  it('treats a missing modelValue as no active filters', () => {
    const wrapper = mountButton(undefined as unknown as FilterValues)
    expect(wrapper.find('[data-testid="advanced-filter-count"]').exists()).toBe(false)
  })

  it('uses a custom label in the text and accessible name', () => {
    const wrapper = mountButton({ type: 'employee', roles: ['a'] }, { label: 'More filters' })
    expect(wrapper.get('button').attributes('aria-label')).toBe('More filters, 2 active')
  })

  it('emits click and is a native button, so Enter and Space activate it', async () => {
    const wrapper = mountButton({})
    const button = wrapper.get('button')
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.attributes('type')).toBe('button')
    await button.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
