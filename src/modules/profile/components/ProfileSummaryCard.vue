<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, SectionCard } from '@/shared/components'
import { parseCalendarDate } from '@/shared/utils/dateUtils'
import type { UserProfile } from '../composables/useProfile'
import ProfileAvatar from './ProfileAvatar.vue'

const props = defineProps<{
  profile: UserProfile
  roles: string[]
}>()

const emit = defineEmits<{
  (e: 'avatar-select', file: File): void
}>()

const isActive = computed(() => props.profile.rawUserData?.isActive)
const joinedYear = computed(() => parseCalendarDate(props.profile.joinedDate)?.getFullYear())
</script>

<template>
  <SectionCard class="overflow-hidden">
    <div class="-mx-shr-lg -mt-shr-lg flex flex-col">
      <div
        class="h-24 bg-linear-to-r from-brand-primary to-brand-secondary"
        aria-hidden="true"
        data-testid="profile-banner"
      ></div>
      <div
        class="flex flex-col items-center gap-shr-md px-shr-lg text-center sm:flex-row sm:items-start sm:gap-shr-xl sm:px-shr-2xl sm:text-left"
      >
        <ProfileAvatar
          class="-mt-12"
          :name="profile.name"
          :avatarUrl="profile.avatarUrl"
          @select="emit('avatar-select', $event)"
        />
        <div class="flex w-full min-w-0 flex-1 flex-col gap-shr-sm sm:pt-shr-md">
          <div
            class="flex flex-col items-center gap-shr-sm sm:flex-row sm:flex-wrap sm:justify-between"
          >
            <h2
              class="max-w-full text-role-card-title font-semibold wrap-anywhere text-neutral-text"
            >
              {{ profile.name }}
            </h2>
            <AppBadge
              v-if="isActive !== undefined"
              :tone="isActive ? 'success' : 'neutral'"
              data-testid="profile-status"
            >
              <i class="pi pi-circle-fill mr-shr-xs scale-50" aria-hidden="true"></i>
              {{ isActive ? 'Active Account' : 'Inactive Account' }}
            </AppBadge>
          </div>
          <p class="text-role-body wrap-anywhere text-neutral-text-secondary">
            {{ profile.email }}
          </p>
          <div class="flex flex-wrap items-center justify-center gap-shr-sm sm:justify-start">
            <div v-if="roles.length" class="contents" data-testid="profile-roles">
              <AppBadge v-for="role in roles" :key="role" :value="role" tone="brand" />
            </div>
            <span
              v-if="joinedYear"
              class="inline-flex items-center gap-shr-xs text-role-caption text-neutral-text-muted"
              data-testid="profile-joined"
            >
              <i class="pi pi-calendar" aria-hidden="true"></i>
              Joined {{ joinedYear }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </SectionCard>
</template>
