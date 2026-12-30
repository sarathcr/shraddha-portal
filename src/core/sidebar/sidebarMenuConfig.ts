import { MODULE_IDS } from '@/core/permissions/moduleIds'
import type { Permission } from '@/core/permissions/permission.types'
import type { ModuleId } from '@/core/permissions/moduleIds'
import router from '@/core/router'
import { useSidebarStore } from '@/core/sidebar/sidebarStore'

export interface MenuItem {
  label: string
  icon: string
  command?: () => Promise<void>
  class?: string
  expandIconPosition?: 'right' | 'left'
  items?: MenuItem[]
  moduleId?: ModuleId
  permission?: Permission
  to?: string
}

type NavigateFn = (path: string) => Promise<void>

const createEventsItem = (navigate: NavigateFn): MenuItem => ({
  label: 'Events',
  icon: 'pi pi-calendar',
  moduleId: MODULE_IDS.Events,
  permission: 'READ',
  to: '/events',
  command: () => navigate('/events'),
})

/** A sub-page maps to the exact backend module that controls it. */
const subPageLink = (
  navigate: NavigateFn,
  label: string,
  icon: string,
  moduleId: ModuleId,
  path: string,
): MenuItem => ({
  label,
  icon,
  moduleId,
  permission: 'READ',
  to: path,
  command: () => navigate(path),
})

const financeLink = subPageLink
const settingsLink = subPageLink

const createFinanceItem = (navigate: NavigateFn): MenuItem => ({
  label: 'Finance',
  icon: 'pi pi-money-bill',
  expandIconPosition: 'right',
  moduleId: MODULE_IDS.Finance,
  permission: 'READ',
  to: '/admin/finance',
  items: [
    financeLink(
      navigate,
      'Fund Groups',
      'pi pi-users',
      MODULE_IDS.FundGroups,
      '/admin/finance/fund-groups',
    ),
    financeLink(
      navigate,
      'Fund Collections',
      'pi pi-wallet',
      MODULE_IDS.FundCollection,
      '/admin/finance/fund-collection',
    ),
  ],
})

const createSettingsItem = (navigate: NavigateFn): MenuItem => ({
  label: 'Settings',
  icon: 'pi pi-cog',
  moduleId: MODULE_IDS.Settings,
  permission: 'READ',
  expandIconPosition: 'right',
  items: [
    {
      label: 'Roles And Access',
      icon: 'pi pi-shield',
      moduleId: MODULE_IDS.RolesAndAccess,
      permission: 'READ',
      to: '/roles',
      command: () => navigate('/roles'),
    },
    settingsLink(
      navigate,
      'Event Types',
      'pi pi-calendar',
      MODULE_IDS.EventTypes,
      '/settings/event-types',
    ),
    settingsLink(
      navigate,
      'Request Types',
      'pi pi-list',
      MODULE_IDS.RequestTypes,
      '/settings/request-types',
    ),
    settingsLink(
      navigate,
      'General',
      'pi pi-sliders-h',
      MODULE_IDS.GeneralSettings,
      '/settings/general',
    ),
  ],
})

const createMainItems = (navigate: NavigateFn): MenuItem[] => [
  {
    label: 'Dashboard',
    icon: 'pi pi-home',
    moduleId: MODULE_IDS.Dashboard,
    permission: 'READ',
    to: '/dashboard',
    command: () => navigate('/dashboard'),
  },
  createEventsItem(navigate),
  {
    label: 'Committee',
    icon: 'pi pi-users',
    moduleId: MODULE_IDS.Committee,
    permission: 'READ',
    to: '/committee',
    command: () => navigate('/committee'),
  },
  {
    label: 'Requests',
    icon: 'pi pi-file-edit',
    moduleId: MODULE_IDS.Requests,
    permission: 'READ',
    to: '/requests',
    command: () => navigate('/requests'),
  },
  {
    label: 'Approvals',
    icon: 'pi pi-check-circle',
    moduleId: MODULE_IDS.Approvals,
    permission: 'READ',
    to: '/approvals',
    command: () => navigate('/approvals'),
  },
]

const createAdminItems = (navigate: NavigateFn): MenuItem[] => [
  createFinanceItem(navigate),
  {
    label: 'Birthday',
    icon: 'pi pi-gift',
    moduleId: MODULE_IDS.BirthdayEvents,
    permission: 'READ',
    to: '/admin/birthday',
    command: () => navigate('/admin/birthday'),
  },
  {
    label: 'Feedbacks',
    icon: 'pi pi-comments',
    moduleId: MODULE_IDS.Feedbacks,
    permission: 'READ',
    to: '/admin/feedbacks',
    command: () => navigate('/admin/feedbacks'),
  },
  {
    label: 'Meeting Minutes',
    icon: 'pi pi-file-word',
    moduleId: MODULE_IDS.MeetingMinutes,
    permission: 'READ',
    to: '/admin/meeting-minutes',
    command: () => navigate('/admin/meeting-minutes'),
  },
  createSettingsItem(navigate),
]

export const createMenuItems = (isModal: () => boolean): MenuItem[] => {
  const sidebarStore = useSidebarStore()

  const navigate = async (path: string): Promise<void> => {
    await router.push(path)
    if (isModal()) {
      sidebarStore.isSidebarVisible = false
    }
  }

  return [...createMainItems(navigate), ...createAdminItems(navigate)]
}
