import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import CommitteeSelect from './CommitteeSelect.vue'
import AppBadge from '@/shared/components/AppBadge.vue'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

const committees: FundCollectionCommitteeDto[] = [
  { id: 'c-2026', year: '2026', startDate: '2026-01-01', endDate: '2026-12-31', isActive: true },
  { id: 'c-2025', year: '2025', startDate: '2025-01-01', endDate: '2025-12-31', isActive: false },
]

/** Renders the value slot and every option through the option slot, like the PrimeVue overlay */
const AppSelectStub = defineComponent({
  props: ['modelValue', 'options', 'loading'],
  emits: ['update:modelValue'],
  setup(props, { slots, emit }) {
    return () =>
      h('div', { 'data-testid': 'app-select' }, [
        slots.value?.({ value: props.modelValue }),
        ...(props.options as unknown[]).map((option, index) =>
          h(
            'div',
            {
              class: 'option',
              onClick: () => emit('update:modelValue', (option as FundCollectionCommitteeDto).id),
              key: index,
            },
            slots.option?.({ option, index }),
          ),
        ),
      ])
  },
})

const mountSelect = (props: Record<string, unknown> = {}) =>
  mount(CommitteeSelect, {
    props: { committees, modelValue: 'c-2026', ...props },
    global: { stubs: { AppSelect: AppSelectStub, AppSkeleton: { template: '<div />' } } },
  })

describe('CommitteeSelect', () => {
  it('renders year, period and status for each option in the given order', () => {
    const options = mountSelect().findAll('[data-testid="committee-option"]')
    expect(options.map((o) => o.text())).toEqual([
      expect.stringContaining('2026'),
      expect.stringContaining('2025'),
    ])
    expect(options[0]!.text()).toContain('Jan 1, 2026 – Dec 31, 2026')
    expect(options[1]!.text()).toContain('Jan 1, 2025 – Dec 31, 2025')
  })

  it('uses success for Active and neutral for Inactive badges', () => {
    const badges = mountSelect()
      .findAll('[data-testid="committee-option"]')
      .map((o) => o.findComponent(AppBadge))
    expect(badges.map((b) => [b.props('tone'), b.text()])).toEqual([
      ['success', 'Active'],
      ['neutral', 'Inactive'],
    ])
  })

  it('shows the selected committee in the value template under the Committee Year label', async () => {
    const wrapper = mountSelect({ modelValue: 'c-2025' })
    expect(wrapper.find('[data-testid="committee-value"]').text()).toContain('2025')
    expect(wrapper.find('[data-testid="committee-value"]').text()).toContain('Inactive')
    await wrapper.setProps({ modelValue: null })
    expect(wrapper.find('[data-testid="committee-value"]').exists()).toBe(false)
    const label = wrapper.get('label[for="fund-committee-select"]')
    expect(label.text()).toBe('Committee Year')
    expect(wrapper.text()).not.toContain('Select a committee')
  })

  it('emits the selected committee id and ignores empty values', async () => {
    const wrapper = mountSelect()
    await wrapper.findAll('.option')[1]!.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['c-2025']])
    wrapper.findComponent(AppSelectStub).vm.$emit('update:modelValue', null)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it('shows the skeleton while the first load is in progress', () => {
    const wrapper = mountSelect({ committees: [], loading: true, modelValue: null })
    expect(wrapper.find('[data-testid="committee-select-skeleton"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="app-select"]').exists()).toBe(false)
  })
})
