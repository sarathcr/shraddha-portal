import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {
  AppButton,
  AppToggleSwitch,
  PermissionModuleCard,
  RecordActionMenu,
} from '@/shared/components'
import type { Role } from '@/modules/roles/types/role.types'
import RoleAccordionItem from './RoleAccordionItem.vue'

const role = (roleName: string): Role => ({
  id: roleName,
  roleName,
  description: '',
  modulePermissions: [],
  isActive: true,
  isEligibleApprover: false,
})

const mountItem = (roleName: string) =>
  mount(RoleAccordionItem, {
    props: {
      role: role(roleName),
      isExpanded: true,
      canUpdate: true,
      canDelete: true,
      canViewHistory: true,
      isSavingPermissions: false,
      permissionsChanged: true,
      permissionModules: [{ moduleId: 'm1', moduleName: 'Finance', permissions: ['READ'] }],
    },
    global: { plugins: [PrimeVue] },
  })

describe('RoleAccordionItem', () => {
  it('locks the Super Admin role: Edit and Delete disabled, status and permissions read-only', () => {
    const wrapper = mountItem('Super Admin')
    const menu = wrapper.findComponent(RecordActionMenu)
    expect(menu.props('editDisabledReason')).toBeTruthy()
    expect(menu.props('deleteDisabledReason')).toBeTruthy()
    expect(wrapper.findComponent(AppToggleSwitch).props('disabled')).toBe(true)
    expect(wrapper.findComponent(PermissionModuleCard).props('disabled')).toBe(true)
    expect(wrapper.findComponent(AppButton).exists()).toBe(false)
  })

  it('leaves other roles editable', () => {
    const wrapper = mountItem('Admin')
    const menu = wrapper.findComponent(RecordActionMenu)
    expect(menu.props('editDisabledReason')).toBeUndefined()
    expect(menu.props('deleteDisabledReason')).toBeUndefined()
    expect(wrapper.findComponent(AppToggleSwitch).props('disabled')).toBe(false)
    expect(wrapper.findComponent(PermissionModuleCard).props('disabled')).toBe(false)
  })
})
