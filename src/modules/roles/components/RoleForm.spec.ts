import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {
  AppCheckbox,
  AppMultiSelect,
  AppToggleSwitch,
  PermissionModuleCard,
} from '@/shared/components'
import RoleForm from './RoleForm.vue'

vi.mock('@/core/permissions/permissionStore', () => ({
  usePermissionStore: () => ({
    fetchAvailableModules: vi.fn().mockResolvedValue([
      { id: '3', module: 'Events', parentModuleId: null },
      { id: '4', module: 'Committee', parentModuleId: null },
      { id: '6', module: 'Finance', parentModuleId: null },
      { id: '13', module: 'Fund Groups', parentModuleId: 6, parentModuleName: 'Finance' },
      { id: '1002', module: 'Settings', parentModuleId: null },
      { id: '2', module: 'Roles and Access', parentModuleId: 1002, parentModuleName: 'Settings' },
    ]),
  }),
}))

const ALL = ['READ', 'CREATE', 'UPDATE', 'DELETE']

const mountForm = async () => {
  const wrapper = mount(RoleForm, { global: { plugins: [PrimeVue] } })
  await flushPromises()
  wrapper.findComponent(AppMultiSelect).vm.$emit('update:modelValue', ['m1', 'm2'])
  await flushPromises()
  return wrapper
}

const selectAll = (wrapper: Awaited<ReturnType<typeof mountForm>>) =>
  wrapper
    .findAllComponents(AppCheckbox)
    .find((c) => c.props('inputId') === 'select-all-permissions')!

describe('RoleForm select all permissions', () => {
  it('omits only Finance and Settings while keeping their child modules', async () => {
    const wrapper = mount(RoleForm, { global: { plugins: [PrimeVue] } })
    await flushPromises()

    expect(wrapper.findComponent(AppMultiSelect).props('options')).toEqual([
      { id: '3', name: 'Events' },
      { id: '4', name: 'Committee' },
      { id: '13', name: 'Finance › Fund Groups' },
      { id: '2', name: 'Settings › Roles and Access' },
    ])
  })

  it('ticks and clears every permission on every selected module', async () => {
    const wrapper = await mountForm()
    expect(selectAll(wrapper).props('modelValue')).toBe(false)

    selectAll(wrapper).vm.$emit('update:modelValue', true)
    await flushPromises()
    for (const card of wrapper.findAllComponents(PermissionModuleCard)) {
      expect(card.props('modelValue')).toEqual(ALL)
    }
    expect(selectAll(wrapper).props('modelValue')).toBe(true)

    selectAll(wrapper).vm.$emit('update:modelValue', false)
    await flushPromises()
    for (const card of wrapper.findAllComponents(PermissionModuleCard)) {
      expect(card.props('modelValue')).toEqual([])
    }
  })

  it('unticks when one permission is removed from a module', async () => {
    const wrapper = await mountForm()
    selectAll(wrapper).vm.$emit('update:modelValue', true)
    await flushPromises()
    wrapper.findAllComponents(PermissionModuleCard)[0].vm.$emit('update:modelValue', ALL.slice(1))
    await flushPromises()
    expect(selectAll(wrapper).props('modelValue')).toBe(false)
  })
})

describe('RoleForm eligible approver toggle', () => {
  const toggle = (wrapper: Awaited<ReturnType<typeof mountForm>>) =>
    wrapper
      .findAllComponents(AppToggleSwitch)
      .find((c) => c.attributes('data-testid') === 'eligible-approver-toggle')!

  it('defaults to off and can be switched on', async () => {
    const wrapper = await mountForm()
    expect(toggle(wrapper).props('modelValue')).toBe(false)
    toggle(wrapper).vm.$emit('update:modelValue', true)
    await flushPromises()
    expect(toggle(wrapper).props('modelValue')).toBe(true)
  })

  it('loads the saved value when editing', async () => {
    const wrapper = mount(RoleForm, {
      global: { plugins: [PrimeVue] },
      props: {
        initialData: {
          id: '1',
          roleName: 'Approver',
          description: 'd',
          modulePermissions: [],
          isActive: true,
          isEligibleApprover: true,
        },
      },
    })
    await flushPromises()
    expect(toggle(wrapper).props('modelValue')).toBe(true)
  })
})
