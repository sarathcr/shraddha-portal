<script setup lang="ts">
import HeaderView from '@/core/layouts/components/HeaderView.vue'
import SidebarView from '@/core/layouts/components/SidebarView.vue'
import { useSidebarStore } from '@/core/sidebar/sidebarStore'
import { watch } from 'vue'
import { useBreakpoints, breakpointsTailwind } from '@vueuse/core'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { enforceCurrentRouteAccess } from '@/core/router'

// --- STATE & STORE ---
const sidebarStore = useSidebarStore()
const permissionStore = usePermissionStore()
const breakpoints = useBreakpoints(breakpointsTailwind)
const isDesktop = breakpoints.greaterOrEqual('lg')

watch(
  () => permissionStore.userPermissions,
  () => {
    enforceCurrentRouteAccess()
  },
  { deep: true },
)

watch(isDesktop, (isNowDesktop, wasPreviouslyDesktop) => {
  if (wasPreviouslyDesktop === undefined) {
    return
  }

  if (isNowDesktop && !wasPreviouslyDesktop) {
    sidebarStore.showSidebar()
  } else if (!isNowDesktop && wasPreviouslyDesktop) {
    sidebarStore.hideSidebar()
  }
})
</script>

<template>
  <div class="dashboardLayout min-h-screen bg-neutral-background p-0">
    <div class="dashboardLayout__frame flex min-h-screen w-full overflow-clip">
      <aside
        v-if="isDesktop"
        class="dashboardLayout__sidebar sticky top-0 h-screen shrink-0 self-start bg-neutral-background transition-[width] duration-300 ease-in-out"
        :class="sidebarStore.isCollapsed ? 'w-[76px]' : 'w-[240px]'"
      >
        <SidebarView />
      </aside>

      <div
        class="m-shr-lg flex min-w-0 flex-1 flex-col overflow-clip rounded-shr-24 border border-neutral-divider bg-white"
      >
        <div
          class="dashboardLayout__header sticky top-0 z-30 shrink-0 border-b border-neutral-divider"
        >
          <HeaderView />
        </div>

        <main class="dashboardLayout__content min-w-0 flex-1 p-shr-lg md:p-shr-2xl">
          <SidebarView v-if="!isDesktop" />
          <RouterView />
        </main>
      </div>
    </div>
  </div>
</template>
