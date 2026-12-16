<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { formatLongDate } from '@/shared/utils/dateUtils'
import { useDashboardAccess } from '../composables/useDashboardAccess'
import type { DashboardAccessKey } from '../config/dashboardPermissions'

const formattedDate = formatLongDate()
const router = useRouter()
const { can } = useDashboardAccess()

const ACTIONS: { label: string; icon: string; route: string; access: DashboardAccessKey }[] = [
  { label: 'New Event', icon: 'pi pi-calendar-plus', route: '/events', access: 'newEvent' },
  { label: 'Roles & Access', icon: 'pi pi-shield', route: '/roles', access: 'members' },
  { label: 'Committee', icon: 'pi pi-users', route: '/committee', access: 'committee' },
]

const quickActions = computed(() => ACTIONS.filter((action) => can[action.access].value))

const navigateTo = async (path: string): Promise<void> => {
  await router.push(path)
}
</script>

<template>
  <div
    class="relative overflow-hidden rounded-shr-12 border border-brand-secondary/50 bg-gradient-to-r from-brand-secondary-light via-brand-secondary to-brand-secondary-hover p-shr-2xl text-neutral-text shadow-shr-raised sm:p-shr-4xl"
  >
    <!-- Background Ambient Lighting Effect -->
    <div
      class="pointer-events-none absolute -right-16 -top-16 size-72 rounded-shr-pill bg-white/35 blur-3xl"
    ></div>
    <div
      class="pointer-events-none absolute right-1/3 -bottom-16 size-64 rounded-shr-pill bg-white/25 blur-2xl"
    ></div>

    <div
      class="relative z-10 flex flex-col justify-between gap-shr-2xl lg:flex-row lg:items-center"
    >
      <!-- Left: Contextual Greeting & Date -->
      <div class="flex flex-col gap-shr-sm">
        <span class="text-role-caption font-medium text-neutral-text">{{ formattedDate }}</span>

        <h1
          class="mt-shr-xs text-role-section-heading font-semibold tracking-role-section-heading text-neutral-text sm:text-role-hero sm:tracking-role-hero"
        >
          A Better Way to Stay Connected.
        </h1>
        <p class="max-w-xl text-role-body text-neutral-text">
          Discover events, connect with members, track finances, and stay informed.
        </p>
      </div>

      <!-- Right: Quick Action Shortcuts -->
      <div v-if="quickActions.length" class="flex flex-wrap items-center gap-shr-sm sm:gap-shr-md">
        <button
          v-for="action in quickActions"
          :key="action.label"
          type="button"
          class="inline-flex h-shr-5xl cursor-pointer items-center justify-center gap-shr-sm rounded-shr-12 border border-white/60 bg-white/55 px-shr-lg text-role-caption font-semibold text-brand-primary shadow-shr-subtle backdrop-blur-xs transition-all duration-150 hover:bg-white/80 active:scale-95 sm:h-shr-6xl sm:text-role-label"
          @click="navigateTo(action.route)"
        >
          <i :class="action.icon" class="text-sm text-brand-primary-hover"></i>
          <span>{{ action.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
