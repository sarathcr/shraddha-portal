import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FundGroupMemberDialog from './FundGroupMemberDialog.vue'

const USERS = [{ label: 'Ravi Kumar', value: 'u1' }]

const mountDialog = (mode: 'add' | 'edit', userOptions = USERS) =>
  mount(FundGroupMemberDialog, {
    props: {
      mode,
      memberName: 'Ravi Kumar',
      userOptions,
      error: '',
      form: { userId: '', role: 'Member' },
    },
    global: {
      stubs: {
        AppDialog: { template: '<div><slot /><slot name="footer" /></div>' },
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppInputText: { template: '<input />' },
        AppSelect: { props: ['inputId', 'options'], template: '<div :id="inputId" />' },
        DialogFooter: true,
      },
    },
  })

const labels = (wrapper: ReturnType<typeof mountDialog>) =>
  wrapper.findAll('label').map((label) => label.text())

describe('FundGroupMemberDialog', () => {
  it('shows one member field, the picker, when adding', () => {
    const wrapper = mountDialog('add')
    expect(labels(wrapper)).toEqual(['Member', 'Role'])
    expect(wrapper.find('#memberUser').exists()).toBe(true)
    expect(wrapper.find('#memberName').exists()).toBe(false)
  })

  it('explains when there is nobody to add', () => {
    const wrapper = mountDialog('add', [])
    expect(wrapper.find('[data-testid="no-selectable-users"]').exists()).toBe(true)
    expect(wrapper.find('#memberName').exists()).toBe(false)
  })

  it('shows one member field, the read-only name, when editing', () => {
    const wrapper = mountDialog('edit')
    expect(labels(wrapper)).toEqual(['Member', 'Role'])
    expect(wrapper.find('#memberUser').exists()).toBe(false)
    expect(wrapper.find('#memberName').exists()).toBe(true)
  })
})
