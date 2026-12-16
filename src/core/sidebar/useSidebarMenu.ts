import { computed, watch, type Ref } from 'vue'
import router from '@/core/router'
import { useSidebarStore } from '@/core/sidebar/sidebarStore'
import { hasEffectiveModuleAccess } from '@/core/permissions/permissionChecker'
import { createMenuItems, type MenuItem } from '@/core/sidebar/sidebarMenuConfig'

const SETTINGS_SUBMENU_PATHS = ['/settings', '/admin/settings', '/roles']

export function filterMenuItems(items: MenuItem[], currentPath: string): MenuItem[] {
  return items
    .map((item): MenuItem | null => {
      const clonedItem: MenuItem = { ...item }

      if (clonedItem.items) {
        clonedItem.items = filterMenuItems(clonedItem.items, currentPath)
      }

      const requiredModule = clonedItem.moduleId
      const hasChildren = clonedItem.items !== undefined
      const hasAccessibleChildren = (clonedItem.items?.length ?? 0) > 0
      const hasParentAccess = !!requiredModule && hasEffectiveModuleAccess(requiredModule)

      // Keep an explicitly granted parent visible, but do not make its inaccessible children
      // available through the sidebar.
      if (hasChildren && !hasAccessibleChildren && hasParentAccess) {
        clonedItem.items = undefined
      }

      const isPermitted = hasChildren
        ? hasAccessibleChildren || hasParentAccess
        : !requiredModule || hasParentAccess

      if (isPermitted || hasAccessibleChildren) {
        clonedItem.class = ''
        if (
          clonedItem.to &&
          (currentPath === clonedItem.to || currentPath.startsWith(clonedItem.to))
        ) {
          clonedItem.class = 'p-menuitem-active'
        }

        if (clonedItem.label === 'Events' && currentPath.startsWith('/events')) {
          clonedItem.class = 'p-menuitem-active'
        } else if (
          clonedItem.label === 'Approvals' &&
          (currentPath.startsWith('/approvals') || currentPath.startsWith('/admin/approvals'))
        ) {
          clonedItem.class = 'p-menuitem-active'
        } else if (
          clonedItem.label === 'Requests' &&
          (currentPath.startsWith('/requests') || currentPath.startsWith('/admin/requests'))
        ) {
          clonedItem.class = 'p-menuitem-active'
        } else if (clonedItem.label === 'Finance' && currentPath.startsWith('/admin/finance')) {
          clonedItem.class = 'p-menuitem-active'
        }

        if (clonedItem.items?.some((subItem) => subItem.class === 'p-menuitem-active')) {
          clonedItem.class = 'p-menuitem-active'
        }

        return clonedItem
      }

      return null
    })
    .filter((item): item is MenuItem => item !== null)
}

const watchSidebarRoute = (sidebarStore: ReturnType<typeof useSidebarStore>): void => {
  watch(
    () => router.currentRoute.value.path,
    (newPath: string) => {
      if (newPath.startsWith('/admin/finance')) {
        sidebarStore.setActiveSubMenu('Finance')
      } else if (SETTINGS_SUBMENU_PATHS.some((path) => newPath.startsWith(path))) {
        sidebarStore.setActiveSubMenu('Settings')
      } else {
        sidebarStore.clearActiveSubMenu()
      }
    },
    { immediate: true },
  )
}

const createItemClickHandler =
  (sidebarStore: ReturnType<typeof useSidebarStore>, isModal: Ref<boolean>) =>
  async (item: MenuItem): Promise<void> => {
    if (item.items && item.items.length > 0) {
      const wasCollapsed = sidebarStore.isCollapsed
      if (wasCollapsed) sidebarStore.toggleCollapse()

      if (sidebarStore.activeSubMenu === item.label) {
        if (!wasCollapsed) sidebarStore.clearActiveSubMenu()
      } else {
        sidebarStore.setActiveSubMenu(item.label)
      }
      return
    }

    if (item.command) {
      await item.command()
    } else if (item.to) {
      sidebarStore.clearActiveSubMenu()
      await router.push(item.to)
      if (isModal.value) sidebarStore.isSidebarVisible = false
    }
  }

const createSubItemClickHandler =
  (sidebarStore: ReturnType<typeof useSidebarStore>, isModal: Ref<boolean>) =>
  async (subItem: MenuItem): Promise<void> => {
    if (subItem.command) {
      await subItem.command()
    } else if (subItem.to) {
      await router.push(subItem.to)
      if (isModal.value) sidebarStore.isSidebarVisible = false
    }
  }

export function useSidebarMenu(isDesktop: Ref<boolean>) {
  const sidebarStore = useSidebarStore()
  const isModal = computed((): boolean => !isDesktop.value)
  const fullMenuItems = computed(() => createMenuItems(() => isModal.value))

  const menuItems = computed((): MenuItem[] => {
    const currentPath = router.currentRoute.value.path
    return filterMenuItems(fullMenuItems.value, currentPath)
  })

  const generalMenuLabels = ['Settings']
  const mainMenuItems = computed(() =>
    menuItems.value.filter((item) => !generalMenuLabels.includes(item.label)),
  )
  const generalMenuItems = computed(() =>
    menuItems.value.filter((item) => generalMenuLabels.includes(item.label)),
  )

  watchSidebarRoute(sidebarStore)

  return {
    isModal,
    mainMenuItems,
    generalMenuItems,
    handleItemClick: createItemClickHandler(sidebarStore, isModal),
    handleSubItemClick: createSubItemClickHandler(sidebarStore, isModal),
  }
}
