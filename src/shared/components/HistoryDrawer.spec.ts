import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Drawer from 'primevue/drawer'
import HistoryDrawer from './HistoryDrawer.vue'
import type { HistoryEntry, HistorySubject } from '@/shared/types/history.types'
import { formatDateTimeIST } from '@/shared/utils/dateUtils'

const auditEntry = (
  changes: HistoryEntry['changes'],
  overrides: Partial<HistoryEntry> = {},
): HistoryEntry => ({
  id: 'audit-1',
  action: 'Updated',
  user: 'Priya Nair',
  description: 'Updated user Nisha Rao',
  source: 'Manual',
  changes,
  date: '2026-10-28T09:45:00Z',
  ...overrides,
})

const userSubject: HistorySubject = {
  kind: 'user',
  name: 'Nisha Rao',
  meta: ['IN284'],
  roles: ['Manager', 'Normal User'],
}

const roleSubject: HistorySubject = {
  kind: 'role',
  name: 'Manager',
  description: 'Manages team operations',
  status: true,
}

const mountDrawer = (props: Record<string, unknown>) =>
  mount(HistoryDrawer, {
    props: { visible: true, historyData: [], ...props },
    global: {
      plugins: [PrimeVue],
      stubs: {
        Drawer: {
          emits: ['update:visible'],
          template:
            '<div><slot name="header" /><button class="drawer-close" @click="$emit(\'update:visible\', false)" /><slot /></div>',
        },
      },
    },
  })

const texts = (wrapper: ReturnType<typeof mountDrawer>, testId: string) =>
  wrapper.findAll(`[data-testid="${testId}"]`).map((el) => el.text())

describe('HistoryDrawer', () => {
  describe('title and record summary', () => {
    it('shows the user summary card', () => {
      const wrapper = mountDrawer({ title: 'User History', subject: userSubject })
      expect(wrapper.get('.p-drawer-title').text()).toBe('User History')
      const card = wrapper.get('[data-testid="history-subject"]')
      expect(card.classes()).toEqual(
        expect.arrayContaining(['bg-brand-primary', 'text-neutral-surface']),
      )
      expect(card.text()).toContain('NR')
      expect(card.get('[data-testid="history-subject-name"]').text()).toBe('Nisha Rao')
      expect(card.get('[data-testid="history-subject-meta"]').text()).toBe('IN284')
      // Same rule as the users table: every role, Normal User last
      const roles = card.findAll('[data-testid="history-subject-roles"] [data-testid="app-badge"]')
      expect(roles.map((r) => [r.text(), r.attributes('data-tone')])).toEqual([
        ['Manager', 'inverse'],
        ['Normal User', 'inverse'],
      ])
      expect(card.find('[data-testid="history-subject-description"]').exists()).toBe(false)
      expect(card.find('.pi-shield').exists()).toBe(false)
    })

    it('shows role badges in the card colours, or "No role assigned" when there are none', () => {
      const badges = (roles: string[]) =>
        mountDrawer({ subject: { ...userSubject, roles } })
          .findAll('[data-testid="history-subject-roles"] [data-testid="app-badge"]')
          .map((b) => [b.text(), b.attributes('data-tone')])
      expect(badges(['Admin', 'Normal User'])).toEqual([
        ['Admin', 'inverse'],
        ['Normal User', 'inverse'],
      ])
      expect(badges(['Normal User'])).toEqual([['Normal User', 'inverse']])
      expect(badges([])).toEqual([['No role assigned', 'inverse']])
    })

    it('shows no roles row for a role subject', () => {
      const wrapper = mountDrawer({ subject: roleSubject })
      expect(wrapper.find('[data-testid="history-subject-roles"]').exists()).toBe(false)
    })

    it('shows the role summary card with status', () => {
      const wrapper = mountDrawer({ title: 'Role History', subject: roleSubject })
      const card = wrapper.get('[data-testid="history-subject"]')
      expect(card.find('.pi-shield').exists()).toBe(true)
      expect(card.get('[data-testid="history-subject-name"]').text()).toBe('Manager')
      expect(card.get('[data-testid="history-subject-description"]').text()).toBe(
        'Manages team operations',
      )
      const status = card.get('[data-testid="history-subject-status"]')
      expect(status.text()).toBe('Active')
      expect(status.attributes('data-tone')).toBe('inverse')
      expect(status.attributes('data-status')).toBe('active')
      expect(status.find('.bg-green-400').exists()).toBe(true)
      const inactive = mountDrawer({ subject: { ...roleSubject, status: false } }).get(
        '[data-testid="history-subject-status"]',
      )
      expect(inactive.text()).toBe('Inactive')
      expect(inactive.attributes('data-status')).toBe('inactive')
      expect(inactive.find('.bg-green-400').exists()).toBe(false)
    })

    it('keeps the summary visible while loading, on error, and when empty', () => {
      for (const props of [{ loading: true }, { error: 'Failed' }, { historyData: [] }]) {
        const wrapper = mountDrawer({ subject: userSubject, ...props })
        expect(wrapper.find('[data-testid="history-subject"]').exists()).toBe(true)
      }
    })

    it('defaults to Audit History without a summary', () => {
      const wrapper = mountDrawer({})
      expect(wrapper.get('.p-drawer-title').text()).toBe('Audit History')
      expect(wrapper.find('[data-testid="history-subject"]').exists()).toBe(false)
    })
  })

  describe('audit timeline', () => {
    it('renders each event with an action-specific marker', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry([], { id: 'u', action: 'Updated' }),
          auditEntry([], { id: 'c', action: 'Created' }),
          auditEntry([], { id: 's', action: 'StatusChanged' }),
          auditEntry([], { id: 'd', action: 'Deleted' }),
          auditEntry([], { id: 'x', action: 'PasswordReset' }),
          auditEntry([], { id: 'i', action: 'Created', source: 'CSV' }),
          auditEntry([], { id: 'iu', action: 'Updated', source: 'CSV' }),
        ],
      })
      const markers = wrapper.findAll('[data-testid="history-marker"]')
      const expected = [
        ['pi-pencil', 'bg-brand-primary'],
        ['pi-plus', 'bg-semantic-success'],
        ['pi-sync', 'bg-semantic-warning'],
        ['pi-trash', 'bg-semantic-error'],
        ['pi-history', 'bg-neutral-text-muted'],
        ['pi-file-import', 'bg-brand-primary'],
        ['pi-pencil', 'bg-brand-primary'],
      ]
      expected.forEach(([icon, tone], i) => {
        expect(markers[i]!.find(`.${icon}`).exists()).toBe(true)
        expect(markers[i]!.classes()).toContain(tone)
      })
      expect(wrapper.get('[data-testid="history-timeline"]').element.tagName).toBe('OL')
    })

    it('shows the headline, date and time, performer, and source badge', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry([
            { field: 'Team', oldValue: 'Finance', newValue: 'Operations' },
            { field: 'Roles', oldValue: 'Manager', newValue: 'Normal User' },
          ]),
        ],
      })
      expect(texts(wrapper, 'history-headline')).toEqual(['Updated team and roles'])
      expect(wrapper.get('time').text()).toBe(formatDateTimeIST('2026-10-28T09:45:00Z'))
      expect(texts(wrapper, 'history-performer')).toEqual(['by Priya Nair'])
      expect(texts(wrapper, 'history-source')).toEqual(['Manual'])
      expect(wrapper.text()).not.toContain('Updated user Nisha Rao')
    })

    it('shows scalar changes with a change-to icon between the values', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry([
            { field: 'Team', oldValue: 'Finance', newValue: 'Operations' },
            { field: 'Description', oldValue: 'Old', newValue: '' },
          ]),
        ],
      })
      expect(texts(wrapper, 'history-change-label')).toEqual(['Team', 'Description'])
      expect(texts(wrapper, 'history-before')).toEqual(['Finance', 'Old'])
      expect(texts(wrapper, 'history-after')).toEqual(['Operations', 'None'])
      const icons = wrapper.findAll('[data-testid="history-change-icon"]')
      expect(icons).toHaveLength(2)
      expect(icons[0]!.classes()).toEqual(
        expect.arrayContaining(['pi-arrow-right', 'text-brand-primary']),
      )
      expect(icons[0]!.attributes('aria-hidden')).toBe('true')
      expect(wrapper.text()).toContain('changed to')
      expect(wrapper.find('.pi-minus-circle').exists()).toBe(false)
      expect(wrapper.find('.pi-plus-circle').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('→')
    })

    it('shows role changes as labelled Added and Removed chips', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry([
            { field: 'Roles', oldValue: 'Manager, Normal User', newValue: 'Admin, Normal User' },
          ]),
        ],
      })
      const change = wrapper.get('[data-testid="history-change"]')
      expect(change.attributes('data-kind')).toBe('list')
      expect(change.text()).toContain('Added')
      expect(change.text()).toContain('Removed')
      expect(change.get('[data-testid="history-added"]').text()).toBe('Admin')
      expect(change.get('[data-testid="history-removed"]').text()).toBe('Manager')
      expect(
        change.get('[data-testid="history-removed"] [data-testid="app-badge"]').classes(),
      ).toContain('line-through')
      expect(change.text()).not.toContain('Normal User')
    })

    it('shows a status change as badges without raw names or booleans', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry([{ field: 'IsActive', oldValue: 'true', newValue: 'false' }], {
            action: 'StatusChanged',
          }),
        ],
      })
      expect(texts(wrapper, 'history-headline')).toEqual(['Status changed to Inactive'])
      expect(wrapper.get('[data-testid="history-before"] [data-testid="app-badge"]').text()).toBe(
        'Active',
      )
      expect(wrapper.get('[data-testid="history-after"] [data-testid="app-badge"]').text()).toBe(
        'Inactive',
      )
      const text = wrapper.text()
      for (const raw of ['StatusChanged', 'IsActive', 'true', 'false']) {
        expect(text).not.toContain(raw)
      }
    })

    it('shows a CSV creation with initial values only', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry(
            [
              { field: 'Team', oldValue: null, newValue: 'Finance' },
              { field: 'Roles', oldValue: null, newValue: 'Manager' },
            ],
            { action: 'Created', source: 'CSV' },
          ),
        ],
      })
      expect(texts(wrapper, 'history-headline')).toEqual(['Created via CSV import'])
      expect(wrapper.find('[data-testid="history-change-icon"]').exists()).toBe(false)
      expect(texts(wrapper, 'history-source')).toEqual(['CSV import'])
      expect(wrapper.get('[data-testid="history-source"]').classes()).toContain(
        'bg-brand-primary-light',
      )
      expect(texts(wrapper, 'history-value')).toEqual(['Finance', 'Manager'])
      expect(wrapper.text()).not.toContain('None')
    })

    it('shows permission changes per module and granted permissions on creation', () => {
      const wrapper = mountDrawer({
        historyData: [
          auditEntry([
            {
              field: 'Permissions',
              oldValue: 'RolesAndAccess: [Read, Delete]',
              newValue: 'RolesAndAccess: [Read, Update]',
            },
          ]),
          auditEntry([{ field: 'Permissions', oldValue: null, newValue: 'Events: [Read]' }], {
            id: 'audit-2',
            action: 'Created',
          }),
        ],
      })
      const modules = wrapper.findAll('[data-testid="history-permission-module"]')
      expect(modules[0]!.text()).toContain('Roles And Access')
      expect(modules[0]!.get('[data-testid="history-added"]').text()).toBe('Update')
      expect(modules[0]!.get('[data-testid="history-removed"]').text()).toBe('Delete')
      expect(modules[1]!.text()).toContain('Events')
      expect(modules[1]!.text()).toContain('Read')
      expect(modules[1]!.find('[data-testid="history-added"]').exists()).toBe(false)
      const tone = (el: ReturnType<typeof wrapper.get>): string | undefined =>
        el.get('[data-testid="app-badge"]').attributes('data-tone')
      expect(tone(modules[0]!.get('[data-testid="history-added"]'))).toBe('success')
      expect(tone(modules[0]!.get('[data-testid="history-removed"]'))).toBe('neutral')
      expect(tone(modules[1]!)).toBe('brand')
    })

    it('shows the description for an event without field changes', () => {
      const wrapper = mountDrawer({ historyData: [auditEntry([], { action: 'Deleted' })] })
      expect(texts(wrapper, 'history-headline')).toEqual(['Deleted'])
      expect(wrapper.text()).toContain('Updated user Nisha Rao')
      expect(wrapper.find('[data-testid="history-change"]').exists()).toBe(false)
    })
  })

  describe('request states', () => {
    it('shows the skeleton while loading, without the empty message or stale entries', () => {
      const wrapper = mountDrawer({
        loading: true,
        historyData: [auditEntry([{ field: 'Roles', oldValue: 'A', newValue: 'B' }])],
      })
      expect(wrapper.find('.history-drawer-skeleton').exists()).toBe(true)
      expect(wrapper.text()).not.toContain('No records found')
      expect(wrapper.find('[data-testid="history-event"]').exists()).toBe(false)
    })

    it('shows a title-only empty state when there is no history, whatever the subject', () => {
      for (const subject of [roleSubject, userSubject, undefined]) {
        const empty = mountDrawer({ historyData: [], subject }).get('[data-testid="history-empty"]')
        expect(empty.text()).toBe('No records found')
      }
    })

    it('shows an error distinct from the empty message', () => {
      const wrapper = mountDrawer({ error: 'Unable to load history. Please try again.' })
      expect(wrapper.get('[role="alert"]').text()).toBe('Unable to load history. Please try again.')
      expect(wrapper.text()).not.toContain('No records found')
    })
  })

  it('renders placeholder entries as before', () => {
    const wrapper = mountDrawer({
      historyData: [
        {
          id: 2,
          action: 'updated',
          user: 'Michael',
          field: 'Permissions',
          oldValue: 'Read Only',
          newValue: 'Read & Write',
          date: '2025-09-10',
        },
      ],
    })
    expect(wrapper.text()).toContain('Field: Permissions')
    expect(wrapper.text()).toContain('→ Read & Write')
    expect(wrapper.text()).toContain('By: Michael')
    expect(wrapper.text()).toContain(formatDateTimeIST('2025-09-10'))
    expect(wrapper.find('[data-testid="history-timeline"]').exists()).toBe(false)
  })

  it('shows the committee summary and committee empty state', () => {
    const subject: HistorySubject = {
      kind: 'committee',
      name: '2026-2027',
      meta: ['01 Apr 2026 – 31 Mar 2027', '3 core members', '2 executive members'],
      status: true,
    }
    const wrapper = mountDrawer({ subject })
    const card = wrapper.get('[data-testid="history-subject"]')
    expect(card.attributes('aria-label')).toBe('Committee details')
    expect(card.find('.pi-users').exists()).toBe(true)
    expect(card.get('[data-testid="history-subject-name"]').text()).toBe('2026-2027')
    expect(card.get('[data-testid="history-subject-meta"]').text()).toContain('3 core members')
    expect(card.get('[data-testid="history-subject-status"]').attributes('data-status')).toBe(
      'active',
    )
    expect(wrapper.get('[data-testid="history-empty"]').text()).not.toContain('this committee')
  })

  it('shows the request type summary and request type empty state', () => {
    const subject: HistorySubject = {
      kind: 'requestType',
      name: 'Event Booking',
      meta: ['Scheduled'],
      status: true,
    }
    const wrapper = mountDrawer({ subject })
    const card = wrapper.get('[data-testid="history-subject"]')
    expect(card.attributes('aria-label')).toBe('Request type details')
    expect(card.find('.pi-list').exists()).toBe(false)
    expect(card.text()).toContain('EB')
    expect(card.get('[data-testid="history-subject-name"]').text()).toBe('Event Booking')
    expect(card.get('[data-testid="history-subject-meta"]').text()).toBe('Scheduled')
    expect(card.get('[data-testid="history-subject-status"]').attributes('data-status')).toBe(
      'active',
    )
    expect(wrapper.get('[data-testid="history-empty"]').text()).not.toContain('this request type')
  })

  it('blocks page scrolling while open', () => {
    const wrapper = mount(HistoryDrawer, {
      props: { visible: true, historyData: [] },
      global: {
        plugins: [PrimeVue],
        stubs: { Drawer: { props: ['blockScroll'], template: '<div />' } },
      },
    })
    expect(wrapper.findComponent(Drawer).props('blockScroll')).toBe(true)
  })

  it('emits update:visible when the drawer is closed', async () => {
    const wrapper = mountDrawer({})
    await wrapper.get('.drawer-close').trigger('click')
    expect(wrapper.emitted('update:visible')?.[0]).toEqual([false])
  })
})
