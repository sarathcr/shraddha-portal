import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMenuItems } from './sidebarMenuConfig'
import { useSidebarStore } from './sidebarStore'
import router from '@/core/router'
import { MODULE_IDS } from '@/core/permissions/moduleIds'

describe('sidebarMenuConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('creates menu items and executes command navigation for non-modal mode', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const sidebarStore = useSidebarStore()
    sidebarStore.isSidebarVisible = true

    const items = createMenuItems(() => false)
    expect(items.length).toBeGreaterThan(0)

    const dashboardItem = items.find((i) => i.label === 'Dashboard')
    expect(dashboardItem).toBeDefined()

    await dashboardItem?.command?.()
    expect(pushSpy).toHaveBeenCalledWith('/dashboard')
    expect(sidebarStore.isSidebarVisible).toBe(true)
  })

  it('closes sidebar when navigating in modal mode', async () => {
    vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const sidebarStore = useSidebarStore()
    sidebarStore.isSidebarVisible = true

    const items = createMenuItems(() => true)
    const settingsItem = items.find((i) => i.label === 'Settings')
    const rolesItem = settingsItem?.items?.find((i) => i.label === 'Roles And Access')
    expect(rolesItem).toBeDefined()

    await rolesItem?.command?.()
    expect(sidebarStore.isSidebarVisible).toBe(false)
  })

  it('executes all menu commands across top-level and nested items', async () => {
    vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const items = createMenuItems(() => false)

    for (const item of items) {
      if (item.command) {
        await item.command()
      }
      if (item.items) {
        for (const subItem of item.items) {
          if (subItem.command) {
            await subItem.command()
          }
        }
      }
    }
    expect(items.length).toBeGreaterThan(0)
  })

  it('groups Roles And Access under Settings', () => {
    const items = createMenuItems(() => false)
    const labels = items.map((i) => i.label)
    expect(labels).not.toContain('Roles And Access')

    const settingsChildren = items.find((i) => i.label === 'Settings')?.items?.map((i) => i.label)
    expect(settingsChildren).toEqual([
      'Roles And Access',
      'Event Types',
      'Request Types',
      'General',
    ])
  })

  it('opens Settings › General', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const general = createMenuItems(() => false)
      .find((i) => i.label === 'Settings')
      ?.items?.find((i) => i.label === 'General')
    expect(general).toMatchObject({
      moduleId: MODULE_IDS.GeneralSettings,
      permission: 'READ',
      to: '/settings/general',
    })
    await general?.command?.()
    expect(pushSpy).toHaveBeenCalledWith('/settings/general')
    pushSpy.mockRestore()
  })

  it('opens All Events directly without Event submenus', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const items = createMenuItems(() => false)

    const eventsItem = items.find((i) => i.label === 'Events')
    expect(eventsItem).toMatchObject({
      moduleId: MODULE_IDS.Events,
      permission: 'READ',
      to: '/events',
    })
    expect(eventsItem?.items).toBeUndefined()

    await eventsItem?.command?.()
    expect(pushSpy).toHaveBeenCalledWith('/events')
  })

  it('links Birthday to its own module and page', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const birthday = createMenuItems(() => false).find((i) => i.label === 'Birthday')
    expect(birthday).toMatchObject({ moduleId: MODULE_IDS.BirthdayEvents, permission: 'READ' })
    await birthday?.command?.()
    expect(pushSpy).toHaveBeenCalledWith('/admin/birthday')
  })

  it('lists Fund Groups before Fund Collections under Finance', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined as never)
    const finance = createMenuItems(() => false).find((i) => i.label === 'Finance')
    expect(finance?.items?.slice(0, 2).map((i) => i.label)).toEqual([
      'Fund Groups',
      'Fund Collections',
    ])
    const fundGroup = finance!.items![0]!
    expect(fundGroup).toMatchObject({
      moduleId: MODULE_IDS.FundGroups,
      permission: 'READ',
      to: '/admin/finance/fund-groups',
    })
    await fundGroup.command?.()
    expect(pushSpy).toHaveBeenCalledWith('/admin/finance/fund-groups')
  })
})
