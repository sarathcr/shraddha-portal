import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import EventCommitteeSelector from './EventCommitteeSelector.vue'
import type { CommitteeList } from '../types/event.types'

const committees: CommitteeList[] = [
  { id: 'committee-active', name: 'Active Committee', isActive: true },
  { id: 'committee-inactive', name: 'Inactive Committee', isActive: false },
]

const mountSelector = (
  committeesToMount: typeof committees = committees,
  modelValue = 'committee-inactive',
) =>
  mount(EventCommitteeSelector, {
    props: { modelValue, committees: committeesToMount },
    global: {
      stubs: {
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppSelect: {
          props: ['modelValue', 'options'],
          template:
            '<div><slot name="value" :value="modelValue" /><div v-for="committee in options" :key="committee.id"><slot name="option" :option="committee" /></div></div>',
        },
        AppBadge: {
          props: ['value'],
          template: '<span class="status-badge">{{ value }}</span>',
        },
      },
    },
  })

describe('EventCommitteeSelector', () => {
  it('renders the committee field as a title-row-compatible control', () => {
    const wrapper = mountSelector()
    expect(wrapper.find('[data-testid="event-committee-selector-field"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="event-committee-selector"]').exists()).toBe(true)
  })

  it('renders the selected committee and status badge', () => {
    const wrapper = mountSelector()
    expect(wrapper.text()).toContain('Inactive Committee')
    expect(wrapper.find('[data-testid="committee-selected-badge"]').text()).toBe('Inactive')
  })

  it('renders active and inactive option badge states', () => {
    const wrapper = mountSelector()
    expect(wrapper.find('[data-testid="committee-option-badge-committee-active"]').text()).toBe(
      'Active',
    )
    expect(wrapper.find('[data-testid="committee-option-badge-committee-inactive"]').text()).toBe(
      'Inactive',
    )
  })

  it('normalizes string status values', () => {
    const stringCommittees: CommitteeList[] = [
      { id: 'committee-active', name: 'Active Committee', isActive: 'active' },
      { id: 'committee-inactive', name: 'Inactive Committee', isActive: 'false' },
    ]
    const wrapper = mountSelector(stringCommittees)

    expect(wrapper.text()).toContain('Active Committee')
    expect(wrapper.find('[data-testid="committee-option-badge-committee-active"]').text()).toBe(
      'Active',
    )
    expect(wrapper.find('[data-testid="committee-option-badge-committee-inactive"]').text()).toBe(
      'Inactive',
    )
  })
})
