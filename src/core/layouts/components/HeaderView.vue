<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useSidebarStore } from '@/core/sidebar/sidebarStore'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { useProfile, filterDisplayRoles } from '@/modules/profile/composables/useProfile'
import router from '@/core/router'
import { useLogout } from '@/core/auth/useLogout'
import { AppBadge, AppMenu, AppPopover, type MenuItem } from '@/shared/components'

const sidebarStore = useSidebarStore()
const permissionStore = usePermissionStore()
const { profile, displayRoles, fetchProfile } = useProfile()

const menuRef = ref<InstanceType<typeof AppMenu> | null>(null)
const avatarImageError = ref(false)
const greeting = ref(getGreeting())
const today = ref(formatToday())
let greetingTimer: ReturnType<typeof setInterval> | undefined

function formatToday(): string {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

watch(
  () => profile.avatarUrl,
  () => {
    avatarImageError.value = false
  },
)

onMounted(() => {
  void fetchProfile()
  greetingTimer = setInterval(() => {
    greeting.value = getGreeting()
    today.value = formatToday()
  }, 60_000)
})

onUnmounted(() => {
  if (greetingTimer) clearInterval(greetingTimer)
})

const userRoles = computed((): string[] => {
  if (displayRoles.value && displayRoles.value.length > 0) return displayRoles.value
  const permRoles = permissionStore.userPermissions.map((p) => p.role).filter(Boolean)
  return [...new Set(filterDisplayRoles(permRoles))]
})
const headerRoles = computed((): string[] =>
  userRoles.value.length ? userRoles.value : ['Member'],
)
const primaryRole = computed((): string => headerRoles.value[0] ?? 'Member')
const extraRoleCount = computed((): number => headerRoles.value.length - 1)
const allRolesLabel = computed((): string => headerRoles.value.join(', '))
// One role per line in the hover tooltip
const rolesTooltip = computed(() => ({
  value: headerRoles.value.join('\n'),
  pt: { text: { class: 'whitespace-pre-line text-role-caption' } },
}))
const rolesPopoverRef = ref<InstanceType<typeof AppPopover> | null>(null)
const toggleRolesPopover = (event: Event): void => {
  rolesPopoverRef.value?.toggle(event)
}
// Account menu: same summary, expanded in place instead of in a popover
const menuRolesExpanded = ref(false)
const menuVisibleRoles = computed((): string[] =>
  menuRolesExpanded.value ? headerRoles.value : headerRoles.value.slice(0, 1),
)
const firstName = computed((): string => profile.name?.trim().split(/\s+/)[0] || 'there')

const roleIcon = (roleName: string): string => {
  const role = roleName.toLowerCase()
  if (/admin|hr/.test(role)) return 'pi pi-shield'
  if (/president|director/.test(role)) return 'pi pi-star'
  if (/treasurer|finance/.test(role)) return 'pi pi-wallet'
  if (/secretary/.test(role)) return 'pi pi-file-edit'
  if (/manager/.test(role)) return 'pi pi-briefcase'
  if (/member/.test(role)) return 'pi pi-users'
  return 'pi pi-user'
}

const userInitials = computed((): string => {
  if (!profile.name) return 'SA'
  const parts = profile.name.trim().split(/\s+/)
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return profile.name.slice(0, 2).toUpperCase()
})

const userMenuItems = computed((): MenuItem[] => [
  {
    label: 'Account Actions',
    items: [
      {
        label: 'Profile',
        icon: 'pi pi-user',
        command: async (): Promise<void> => {
          await router.push('/profile')
        },
      },
      {
        label: 'Sign Out',
        icon: 'pi pi-sign-out',
        class: 'text-rose-600',
        command: async (): Promise<void> => {
          await handleLogout()
        },
      },
    ],
  },
])

const toggleUserMenu = (event: Event): void => {
  menuRef.value?.toggle(event)
}

const { signOut } = useLogout()

const handleLogout = async (): Promise<void> => {
  await signOut()
}
</script>

<template>
  <header
    class="flex h-auto min-w-0 min-h-20 items-center justify-between gap-2 bg-white px-shr-lg py-shr-lg md:px-shr-2xl"
  >
    <button
      type="button"
      class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-shr-12 text-neutral-text-secondary transition-colors duration-200 hover:bg-neutral-background hover:text-neutral-text lg:hidden"
      aria-label="Toggle navigation sidebar"
      @click="sidebarStore.toggleSidebar()"
    >
      <i class="pi pi-bars text-lg" aria-hidden="true"></i>
    </button>

    <div class="min-w-0 flex-1">
      <p
        class="truncate font-poppins text-role-card-title font-semibold text-neutral-text"
        data-testid="header-greeting"
      >
        {{ greeting }}, {{ firstName }}
      </p>
      <div class="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span class="font-poppins text-role-caption text-neutral-text-muted">{{ today }}</span>
        <span class="hidden text-role-caption text-neutral-border sm:inline" aria-hidden="true"
          >•</span
        >

        <!-- Primary role, plus a "+N more" chip that lists every role on hover, focus or tap -->
        <AppBadge tone="brand" size="sm" class="min-w-0 gap-1" data-testid="header-role">
          <i :class="roleIcon(primaryRole)" class="text-[9px]" aria-hidden="true"></i>
          <span class="truncate">{{ primaryRole }}</span>
        </AppBadge>
        <button
          v-if="extraRoleCount > 0"
          v-tooltip.bottom="rolesTooltip"
          type="button"
          class="shrink-0 cursor-pointer rounded-shr-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          :aria-label="`Show all ${headerRoles.length} roles: ${allRolesLabel}`"
          aria-haspopup="dialog"
          aria-controls="header_roles_popover"
          data-testid="header-more-roles"
          @click="toggleRolesPopover"
        >
          <AppBadge tone="neutral" size="sm" class="hover:bg-neutral-divider">
            +{{ extraRoleCount }} more
          </AppBadge>
        </button>
        <AppPopover id="header_roles_popover" ref="rolesPopoverRef">
          <div class="max-w-72 font-poppins">
            <p class="mb-2 text-role-caption font-semibold text-neutral-text">Your roles</p>
            <ul class="flex flex-wrap gap-1" aria-label="Your roles">
              <li v-for="role in headerRoles" :key="role">
                <AppBadge tone="brand" size="sm" class="gap-1" data-testid="header-popover-role">
                  <i :class="roleIcon(role)" class="text-[9px]" aria-hidden="true"></i>
                  {{ role }}
                </AppBadge>
              </li>
            </ul>
          </div>
        </AppPopover>
      </div>
    </div>

    <div class="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        class="relative flex size-9 cursor-pointer items-center justify-center rounded-shr-pill border border-neutral-divider bg-white text-neutral-text-secondary transition-colors duration-200 hover:border-neutral-border hover:bg-neutral-background hover:text-neutral-text"
        aria-label="View notifications"
      >
        <i class="pi pi-bell text-sm" aria-hidden="true"></i>
        <span
          class="absolute right-2 top-2 size-1.5 rounded-shr-pill bg-brand-primary ring-2 ring-white"
          aria-hidden="true"
        ></span>
      </button>

      <button
        type="button"
        class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-shr-pill transition-opacity duration-200 hover:opacity-80"
        aria-haspopup="true"
        aria-controls="user_header_menu"
        :aria-label="`Account menu for ${profile.name}`"
        @click="toggleUserMenu"
      >
        <div
          v-if="profile.avatarUrl && !avatarImageError"
          class="size-9 shrink-0 overflow-hidden rounded-shr-pill border border-neutral-divider"
        >
          <img
            :src="profile.avatarUrl"
            :alt="profile.name"
            class="size-full object-cover"
            @error="avatarImageError = true"
          />
        </div>
        <div
          v-else
          class="flex size-9 shrink-0 select-none items-center justify-center rounded-shr-pill bg-brand-primary-light font-poppins text-role-caption font-semibold text-brand-primary"
        >
          {{ userInitials }}
        </div>
      </button>
    </div>

    <AppMenu
      id="user_header_menu"
      ref="menuRef"
      :model="userMenuItems"
      :popup="true"
      @hide="menuRolesExpanded = false"
      class="!min-w-[260px] !overflow-hidden !rounded-shr-12 !border !border-neutral-divider !bg-white !p-shr-sm !shadow-shr-overlay"
    >
      <template #start>
        <div
          class="mb-shr-sm flex items-center gap-shr-md border-b border-neutral-divider px-shr-sm py-shr-md"
        >
          <div
            v-if="profile.avatarUrl && !avatarImageError"
            class="size-10 shrink-0 overflow-hidden rounded-shr-pill border border-neutral-divider"
          >
            <img
              :src="profile.avatarUrl"
              :alt="profile.name"
              class="size-full object-cover"
              @error="avatarImageError = true"
            />
          </div>
          <div
            v-else
            class="flex size-10 shrink-0 items-center justify-center rounded-shr-pill bg-brand-primary-light font-poppins text-role-label font-semibold text-brand-primary"
          >
            {{ userInitials }}
          </div>
          <div class="flex min-w-0 flex-col">
            <span class="truncate font-poppins text-role-label font-semibold text-neutral-text">
              {{ profile.name || 'User' }}
            </span>
            <span class="truncate font-poppins text-xs text-neutral-text-muted">
              {{ profile.email }}
            </span>
          </div>
        </div>
        <div class="mb-shr-sm border-b border-neutral-divider px-shr-sm pb-shr-md">
          <p class="mb-1.5 font-poppins text-role-caption text-neutral-text-muted">Your roles</p>
          <!-- First role plus "+N more"; expands in place, as a popover would close the menu -->
          <ul
            id="menu_roles_list"
            class="flex flex-wrap items-center gap-1"
            aria-label="Your roles"
          >
            <li v-for="role in menuVisibleRoles" :key="role">
              <AppBadge tone="brand" size="sm" class="gap-1" data-testid="menu-role">
                <i :class="roleIcon(role)" class="text-[9px]" aria-hidden="true"></i>
                {{ role }}
              </AppBadge>
            </li>
            <li v-if="extraRoleCount > 0">
              <button
                v-tooltip.bottom="{ ...rolesTooltip, disabled: menuRolesExpanded }"
                type="button"
                class="cursor-pointer rounded-shr-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                :aria-expanded="menuRolesExpanded"
                aria-controls="menu_roles_list"
                :aria-label="
                  menuRolesExpanded ? 'Show fewer roles' : `Show all ${headerRoles.length} roles`
                "
                data-testid="menu-more-roles"
                @click.stop="menuRolesExpanded = !menuRolesExpanded"
              >
                <AppBadge tone="neutral" size="sm" class="hover:bg-neutral-divider">
                  {{ menuRolesExpanded ? 'Show less' : `+${extraRoleCount} more` }}
                </AppBadge>
              </button>
            </li>
          </ul>
        </div>
      </template>
    </AppMenu>
  </header>
</template>
