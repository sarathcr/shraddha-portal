import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import EventTypeSelect from './EventTypeSelect.vue'

const AppSelectStub = defineComponent({
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template: '<button @click="$emit(\'update:modelValue\', null)">Clear</button>',
})

describe('EventTypeSelect', () => {
  it('passes null to the select and emits an empty string after clearing', async () => {
    const wrapper = mount(EventTypeSelect, {
      props: {
        modelValue: 'type-1',
        options: [{ id: 'type-1', eventTypeName: 'Community' }],
      },
      global: { stubs: { AppSelect: AppSelectStub, AppBadge: true } },
    })

    const select = wrapper.findComponent(AppSelectStub)
    expect(select.props('modelValue')).toBe('type-1')

    await select.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])

    await wrapper.setProps({ modelValue: '' })
    expect(wrapper.findComponent(AppSelectStub).props('modelValue')).toBeNull()
  })
})
