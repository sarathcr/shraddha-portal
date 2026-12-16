<script lang="ts" setup>
import { useSidebarStore } from '@/core/sidebar/sidebarStore'
import { AppDrawer, AppLogo } from '@/shared/components'
import { useBreakpoints, breakpointsTailwind } from '@vueuse/core'
import { useSidebarMenu } from '@/core/sidebar/useSidebarMenu'
import SidebarNavList from './SidebarNavList.vue'

const sidebarStore = useSidebarStore()
const breakpoints = useBreakpoints(breakpointsTailwind)
const isDesktop = breakpoints.greaterOrEqual('lg')

const { mainMenuItems, generalMenuItems, handleItemClick, handleSubItemClick } =
  useSidebarMenu(isDesktop)
</script>

<template>
  <div
    v-if="isDesktop"
    class="flex h-full flex-row overflow-visible bg-neutral-background p-shr-sm transition-all duration-300"
  >
    <nav
      class="flex h-full shrink-0 flex-col gap-shr-xs bg-neutral-background p-shr-xs pb-16 transition-all duration-300"
      :class="sidebarStore.isCollapsed ? 'w-[56px] overflow-visible' : 'w-[220px] overflow-y-auto'"
      aria-label="Main navigation"
    >
      <div class="mb-3 flex min-h-12 items-center justify-center rounded-shr-12 bg-white px-0 py-2">
        <AppLogo v-if="!sidebarStore.isCollapsed" variant="emblem" size="compact" />
        <img v-else src="@/assets/logo-emblem.png" alt="Shraddha" class="size-8 object-contain" />
      </div>

      <SidebarNavList
        :main-menu-items="mainMenuItems"
        :general-menu-items="generalMenuItems"
        :is-collapsed="sidebarStore.isCollapsed"
        @item-click="handleItemClick"
        @sub-item-click="handleSubItemClick"
      />
    </nav>
  </div>

  <!-- Mobile Drawer View (rendered when !isDesktop) -->
  <AppDrawer
    v-else
    v-model:visible="sidebarStore.isSidebarVisible"
    :modal="true"
    position="left"
    class="mobile-sidebar-drawer w-72"
  >
    <template #header>
      <div class="flex items-center justify-between border-b border-neutral-divider p-4">
        <AppLogo variant="emblem" size="compact" />
      </div>
    </template>

    <div class="flex h-full flex-col justify-between overflow-y-auto p-4">
      <nav class="flex flex-col gap-1" aria-label="Mobile navigation">
        <SidebarNavList
          :main-menu-items="mainMenuItems"
          :general-menu-items="generalMenuItems"
          :is-collapsed="false"
          @item-click="handleItemClick"
          @sub-item-click="handleSubItemClick"
        />
      </nav>
    </div>
  </AppDrawer>
</template>

<style lang="scss">
.mobile-sidebar-drawer {
  .p-drawer-content {
    padding: 0 !important;
  }
}
</style>
