import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import DashboardHero from './DashboardHero.vue'

const push = vi.hoisted(() => vi.fn())
const granted = vi.hoisted(() => ({ set: new Set<string>() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/core/permissions/permissionChecker', () => ({
  // Grants are written as `Name:ACTION`; the checker receives module IDs
  canPerformAction: (id: string, p: string) =>
    granted.set.has(
      `${({ '2': 'RolesAndAccess', '3': 'Events', '4': 'Committee', '5': 'Approvals', '6': 'Finance' } as Record<string, string>)[id]}:${p}`,
    ),
}))

const buttons = (wrapper: ReturnType<typeof mount>): string[] =>
  wrapper.findAll('button').map((b) => b.text())

beforeEach(() => {
  push.mockReset()
  granted.set = new Set(['Events:READ', 'Events:CREATE', 'RolesAndAccess:READ', 'Committee:READ'])
})

describe('DashboardHero', () => {
  it('renders the welcome message and no Live badge', () => {
    const wrapper = mount(DashboardHero)
    expect(wrapper.text()).toContain('A Better Way to Stay Connected.')
    expect(wrapper.text()).toContain(
      'Discover events, connect with members, track finances, and stay informed.',
    )
    expect(wrapper.text()).not.toContain('Live')
  })

  it('renders all quick actions for a user with every permission', () => {
    expect(buttons(mount(DashboardHero))).toEqual(['New Event', 'Roles & Access', 'Committee'])
  })

  it('hides New Event without Events CREATE', () => {
    granted.set = new Set(['Events:READ', 'Committee:READ'])
    expect(buttons(mount(DashboardHero))).toEqual(['Committee'])
  })

  it('hides every action without permissions', () => {
    granted.set = new Set()
    expect(buttons(mount(DashboardHero))).toEqual([])
  })

  it('navigates through the router', async () => {
    const wrapper = mount(DashboardHero)
    await wrapper.findAll('button')[0]!.trigger('click')
    expect(push).toHaveBeenCalledWith('/events')
  })
})
