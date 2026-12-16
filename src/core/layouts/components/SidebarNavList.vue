<script setup lang="ts">
import { computed } from 'vue'
import type { MenuItem } from '@/core/sidebar/sidebarMenuConfig'
import { useSidebarStore } from '@/core/sidebar/sidebarStore'

const props = defineProps<{
  mainMenuItems: MenuItem[]
  generalMenuItems: MenuItem[]
  isCollapsed?: boolean
}>()

const emit = defineEmits<{
  (e: 'item-click', item: MenuItem): void
  (e: 'sub-item-click', subItem: MenuItem): void
}>()

const sidebarStore = useSidebarStore()

const sections = computed(() =>
  [
    { title: 'Menu', items: props.mainMenuItems },
    { title: 'General', items: props.generalMenuItems },
  ].filter((section) => section.items.length > 0),
)

const isActive = (item: MenuItem): boolean => item.class === 'p-menuitem-active'
const hasSubItems = (item: MenuItem): boolean => Boolean(item.items?.length)
const isExpanded = (item: MenuItem): boolean =>
  hasSubItems(item) && sidebarStore.activeSubMenu === item.label

/** Parents with a visible submenu stay unfilled; the active child carries the highlight. */
const isItemHighlighted = (item: MenuItem): boolean => {
  if (hasSubItems(item) && !props.isCollapsed) return false
  return isActive(item) || sidebarStore.activeSubMenu === item.label
}

const itemStateClass = (item: MenuItem): string => {
  if (isItemHighlighted(item)) return 'bg-brand-primary font-medium text-white'
  if (hasSubItems(item) && (isExpanded(item) || isActive(item))) {
    return 'font-medium text-neutral-text hover:bg-neutral-surface'
  }
  return 'text-neutral-text-muted hover:bg-neutral-surface hover:text-brand-primary'
}

const iconStateClass = (item: MenuItem): string => {
  if (isItemHighlighted(item)) return 'text-white'
  if (hasSubItems(item) && (isExpanded(item) || isActive(item))) return 'text-neutral-text'
  return 'text-neutral-text-muted group-hover:text-brand-primary'
}
</script>

<template>
  <template v-for="(section, sectionIndex) in sections" :key="section.title">
    <div
      v-if="!isCollapsed && sectionIndex > 0"
      class="my-3 border-t border-neutral-divider"
      aria-hidden="true"
    ></div>
    <p
      v-if="!isCollapsed"
      class="px-3 pb-1 pt-1 font-poppins text-role-caption font-medium uppercase tracking-wide text-neutral-text-muted"
    >
      {{ section.title }}
    </p>
    <div v-for="item in section.items" :key="item.label" class="relative">
      <button
        type="button"
        v-tooltip.right="isCollapsed ? item.label : undefined"
        class="group relative flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-shr-12 px-3 text-left font-poppins text-sm transition-all duration-200 before:absolute before:left-0 before:top-1/2 before:h-shr-2xl before:w-shr-xs before:-translate-y-1/2 before:rounded-r-full before:bg-brand-primary before:opacity-0 before:transition-opacity before:content-[''] hover:before:opacity-100"
        :class="[isCollapsed ? 'justify-center px-2' : '', itemStateClass(item)]"
        :aria-current="isActive(item) && !hasSubItems(item) ? 'page' : undefined"
        :aria-expanded="hasSubItems(item) ? isExpanded(item) : undefined"
        @click="emit('item-click', item)"
      >
        <i
          :class="[item.icon, iconStateClass(item)]"
          class="shrink-0 text-sm transition-colors"
          aria-hidden="true"
        ></i>
        <span v-if="!isCollapsed" class="min-w-0 flex-1 truncate">{{ item.label }}</span>
        <i
          v-if="!isCollapsed && hasSubItems(item)"
          class="pi pi-chevron-down !text-xs leading-none text-neutral-text-muted transition-transform duration-200"
          :class="{ '-rotate-90': !isExpanded(item) }"
          aria-hidden="true"
        ></i>
      </button>
      <div
        v-if="!isCollapsed && isExpanded(item)"
        class="ml-[18px] flex flex-col"
        role="group"
        :aria-label="`${item.label} submenu`"
      >
        <div v-for="(sub, subIndex) in item.items" :key="sub.label" class="relative pl-4">
          <!-- Tree connector: curved branch into this item, plus a trunk down to the next one -->
          <span
            class="pointer-events-none absolute left-0 top-0 h-1/2 w-3 rounded-bl-lg border-b border-l border-neutral-border"
            aria-hidden="true"
          ></span>
          <span
            v-if="subIndex < (item.items?.length ?? 0) - 1"
            class="pointer-events-none absolute bottom-0 left-0 top-1/2 border-l border-neutral-border"
            aria-hidden="true"
          ></span>
          <button
            type="button"
            class="flex min-h-9 w-full cursor-pointer items-center rounded-shr-12 px-2 text-left font-poppins text-sm transition-colors"
            :class="
              isActive(sub)
                ? 'bg-brand-primary font-medium text-white'
                : 'text-neutral-text-secondary hover:bg-neutral-surface hover:text-brand-primary'
            "
            :aria-current="isActive(sub) ? 'page' : undefined"
            @click="emit('sub-item-click', sub)"
          >
            <span class="truncate">{{ sub.label }}</span>
          </button>
        </div>
      </div>
    </div>
  </template>
</template>
