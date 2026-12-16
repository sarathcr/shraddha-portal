import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CommitteeAccordionItem from './CommitteeAccordionItem.vue'
import type { Committee } from '../types/committee.types'

const committee: Committee = {
  id: 'c1',
  year: '2025',
  startDate: '2025-01-01',
  endDate: '2025-12-31',
  coreMembers: [
    { userId: 'u1', userName: 'Arun Kumar', roles: [{ role: 'President', roleId: '1' }] },
  ],
  executiveMembers: [{ userId: 'u2', userName: 'Anjali Raj' }],
  isActive: true,
}
const perms = { canUpdate: true, canDelete: true, canView: true, canViewHistory: true }

const mountItem = (props: Record<string, unknown> = {}) =>
  mount(CommitteeAccordionItem, {
    props: { committee, expanded: false, ...perms, ...props },
    global: {
      stubs: {
        Menu: {
          props: ['model'],
          setup: (_: unknown, { expose }: { expose: (e: object) => void }) =>
            expose({ toggle: () => undefined }),
          template:
            '<div class="menu"><button v-for="i in model" :key="i.label" :title="i.label" @click="i.command()" /></div>',
        },
      },
    },
  })

describe('CommitteeAccordionItem', () => {
  it('shows year and status but no members when collapsed', () => {
    const w = mountItem()
    expect(w.text()).toContain('2025')
    expect(w.text()).toContain('Active')
    expect(w.text()).not.toContain('Arun Kumar')
    expect(w.find('[aria-expanded]').attributes('aria-expanded')).toBe('false')
  })

  it('emits toggle from the header button', async () => {
    const w = mountItem()
    await w.find('[aria-expanded]').trigger('click')
    expect(w.emitted('toggle')).toEqual([['c1']])
  })

  it('shows period, members with designation when expanded', () => {
    const w = mountItem({ expanded: true })
    expect(w.text()).toContain('Arun Kumar')
    expect(w.text()).toContain('President')
    expect(w.text()).toContain('Anjali Raj')
    expect(w.text()).toContain('Period of action')
  })

  it('shows the actions menu in the header, even when collapsed', () => {
    const w = mountItem()
    expect(w.find('button[title="Actions for committee 2025"]').exists()).toBe(true)
    for (const t of ['History', 'Edit', 'Delete', 'View'])
      expect(w.find(`.menu button[title="${t}"]`).exists()).toBe(true)
  })

  it('omits the menu when no action is permitted', () => {
    const w = mountItem({
      canUpdate: false,
      canDelete: false,
      canView: false,
      canViewHistory: false,
    })
    expect(w.find('button[title="Actions for committee 2025"]').exists()).toBe(false)
  })

  it('hides Edit and Delete for read-only users', () => {
    const w = mountItem({ expanded: true, canUpdate: false, canDelete: false })
    expect(w.find('.menu button[title="Edit"]').exists()).toBe(false)
    expect(w.find('.menu button[title="Delete"]').exists()).toBe(false)
    expect(w.find('.menu button[title="View"]').exists()).toBe(true)
  })

  it('emits action events', async () => {
    const w = mountItem({ expanded: true })
    for (const t of ['History', 'Edit', 'Delete', 'View'])
      await w.find(`.menu button[title="${t}"]`).trigger('click')
    for (const e of ['history', 'edit', 'delete', 'view']) expect(w.emitted(e)).toBeTruthy()
  })
})

describe('CommitteeAccordionItem status badge', () => {
  it.each([
    [true, 'Active'],
    [false, 'Inactive'],
  ])('shows only a badge when isActive is %s', (isActive, label) => {
    const w = mountItem({ committee: { ...committee, isActive } })
    expect(w.findComponent({ name: 'AppBadge' }).text()).toBe(label)
    expect(w.findComponent({ name: 'ToggleSwitch' }).exists()).toBe(false)
  })
})
