import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import FundGroupMembersCard from './FundGroupMembersCard.vue'
import { ActionMenuStub } from '../test/actionMenuStub'

const members = [
  { id: 'u1', name: 'Aarav Mehta', email: 'aarav@shraddha.com' },
  { id: 'u4', name: 'Asha Nair', email: 'asha@shraddha.com' },
]

const mountCard = (props: Record<string, unknown> = {}) =>
  mount(FundGroupMembersCard, {
    props: { members, coordinatorId: 'u4', canUpdate: true, canDelete: true, ...props },
    global: { plugins: [PrimeVue], stubs: { ActionMenu: ActionMenuStub } },
  })

describe('FundGroupMembersCard', () => {
  it('lists members with email and the coordinator mark, with Add Member', async () => {
    const wrapper = mountCard()
    expect(wrapper.text()).toContain('Members (2)')
    expect(wrapper.text()).toContain('asha@shraddha.com')
    expect(wrapper.findAll('[data-testid="coordinator-mark"]')).toHaveLength(1)
    await wrapper.get('[data-testid="add-member"]').trigger('click')
    expect(wrapper.emitted('add')).toHaveLength(1)
  })

  it('gives each row a labelled menu emitting Edit, Delete and History', async () => {
    const wrapper = mountCard()
    const menus = wrapper.findAll('.action-menu')
    expect(menus.map((m) => m.attributes('data-title'))).toEqual([
      'Actions for Aarav Mehta',
      'Actions for Asha Nair',
    ])
    await wrapper.get('[data-testid="member-edit-u1"]').trigger('click')
    await wrapper.get('[data-testid="member-delete-u1"]').trigger('click')
    await wrapper.get('[data-testid="member-history-u1"]').trigger('click')
    expect(wrapper.emitted('edit')?.[0]).toEqual([members[0]])
    expect(wrapper.emitted('delete')?.[0]).toEqual([members[0]])
    expect(wrapper.emitted('history')?.[0]).toEqual([members[0]])
  })

  it('disables Delete for the coordinator and explains why', () => {
    const del = mountCard().get('[data-testid="member-delete-u4"]')
    expect(del.attributes('disabled')).toBeDefined()
    expect(del.attributes('title')).toBe('Make another member the coordinator first.')
  })

  it('shows only History, and no Add Member, for read-only users', () => {
    const wrapper = mountCard({ readonly: true, canUpdate: false, canDelete: false })
    expect(wrapper.find('[data-testid="add-member"]').exists()).toBe(false)
    expect(
      wrapper
        .findAll('.action-menu')[0]!
        .findAll('button')
        .map((b) => b.text()),
    ).toEqual(['History'])
    expect(wrapper.text()).toContain('Aarav Mehta')
  })
})
