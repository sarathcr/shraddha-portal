import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ViewModeToggle from './ViewModeToggle.vue'

const mountToggle = (modelValue: 'table' | 'card' = 'table') =>
  mount(ViewModeToggle, {
    props: {
      modelValue,
      'onUpdate:modelValue': (value: 'table' | 'card') => wrapper.setProps({ modelValue: value }),
    },
  })
let wrapper: ReturnType<typeof mountToggle>

describe('ViewModeToggle.vue', () => {
  it('marks the current mode as pressed', () => {
    wrapper = mountToggle('table')
    expect(wrapper.get('[data-testid="view-mode-table"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-testid="view-mode-card"]').attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('[data-testid="view-mode-table"]').classes()).toContain('bg-neutral-surface')
  })

  it('switches mode on click', async () => {
    wrapper = mountToggle('table')
    await wrapper.get('[data-testid="view-mode-card"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['card']])
    expect(wrapper.get('[data-testid="view-mode-card"]').attributes('aria-pressed')).toBe('true')
  })

  it('names each button for assistive technology', () => {
    wrapper = mountToggle()
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('View mode')
    expect(wrapper.get('[data-testid="view-mode-card"]').attributes('aria-label')).toBe('Card View')
  })
})
