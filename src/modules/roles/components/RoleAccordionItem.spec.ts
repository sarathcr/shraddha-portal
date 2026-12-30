import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {
  AppButton,
  AppToggleSwitch,
  PermissionModuleCard,
  RecordActionMenu,
  TruncatedText,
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

type PermissionModuleFixture = {
  moduleId: string
  moduleName: string
  parentModuleId?: number | null
  parentModuleName?: string | null
  permissions: string[]
}

const mountItem = (
  roleName: string,
  permissionModules: PermissionModuleFixture[] = [
    { moduleId: 'm1', moduleName: 'Finance', permissions: ['READ'] },
  ],
) =>
  mount(RoleAccordionItem, {
    props: {
      role: role(roleName),
      isExpanded: true,
      canUpdate: true,
      canDelete: true,
      canViewHistory: true,
      isSavingPermissions: false,
      permissionsChanged: true,
      permissionModules,
    },
    global: { plugins: [PrimeVue] },
  })

describe('RoleAccordionItem', () => {
  it('cuts a long description to one line, leaving the full text to the tooltip', async () => {
    const wrapper = mountItem('Editor')
    const description = () => wrapper.getComponent(TruncatedText)
    expect(description().text()).toBe('No description provided.')
    const long = 'Manages every portal page. '.repeat(20).trim()
    await wrapper.setProps({ role: { ...role('Editor'), description: long } })
    expect(description().props()).toMatchObject({ text: long, maxWidth: 'min(100%, 28rem)' })
    expect(description().classes()).toContain('truncate')
  })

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

  it('hides Finance and Settings main permission cards but keeps their child cards', () => {
    const wrapper = mountItem('Admin', [
      {
        moduleId: '6',
        moduleName: 'Finance',
        permissions: ['READ'],
      },
      {
        moduleId: '13',
        moduleName: 'Fund Groups',
        parentModuleId: 6,
        parentModuleName: 'Finance',
        permissions: ['READ'],
      },
      {
        moduleId: '1002',
        moduleName: 'Settings',
        permissions: [],
      },
      {
        moduleId: '2',
        moduleName: 'Roles and Access',
        parentModuleId: 1002,
        parentModuleName: 'Settings',
        permissions: [],
      },
    ])

    const cardTitles = wrapper
      .findAllComponents(PermissionModuleCard)
      .map((card) => card.props('title'))
    expect(cardTitles).toEqual(['Fund Groups', 'Roles and Access'])
    expect(wrapper.text()).toContain('Finance')
    expect(wrapper.text()).toContain('Settings')
  })
})
