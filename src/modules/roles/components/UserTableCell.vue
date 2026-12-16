<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, BadgeOverflowList } from '@/shared/components'
import { displayRoles, roleBadgeTone } from '@/shared/utils/roleBadge'
import type { OptionItem, User } from '@/modules/roles/types/user.types'
import { getAssignedRoleBadges } from '../utils/userHelpers'

export type UserCellField = 'name' | 'email' | 'team' | 'designation' | 'roles' | 'isActive'

const props = defineProps<{
  field: UserCellField
  row: User
  roleOptions: OptionItem[]
}>()

const roleBadges = computed(() =>
  displayRoles(getAssignedRoleBadges(props.row, props.roleOptions), (r) => r.label),
)
const roleItems = computed(() =>
  roleBadges.value.map((role) => ({
    key: String(role.key),
    label: role.label,
    tone: roleBadgeTone(role.label),
  })),
)
</script>

<template>
  <!-- Every badge in the users table is a small AppBadge, like the other tables -->
  <div v-if="field === 'name'" class="flex min-w-36 flex-col">
    <span class="font-poppins text-role-label font-semibold text-neutral-text">{{ row.name }}</span>
    <span class="font-poppins text-role-caption text-neutral-text-muted">{{ row.employeeId }}</span>
  </div>
  <span
    v-else-if="field === 'email'"
    class="block truncate font-poppins text-role-label text-neutral-text"
  >
    {{ row.email }}
  </span>
  <template v-else-if="field === 'team'">
    <AppBadge v-if="row.team" :value="row.team" tone="brand" size="sm" />
    <span v-else class="font-poppins text-role-caption italic text-neutral-text-muted"
      >Unassigned</span
    >
  </template>
  <template v-else-if="field === 'designation'">
    <span v-if="row.designation" class="font-poppins text-role-label text-neutral-text">{{
      row.designation
    }}</span>
    <span v-else class="font-poppins text-role-caption italic text-neutral-text-muted">N/A</span>
  </template>
  <template v-else-if="field === 'roles'">
    <!-- First role, plus a "+N" chip that lists every role on hover or tap -->
    <BadgeOverflowList
      v-if="roleItems.length"
      :items="roleItems"
      :popoverId="`user_roles_popover_${row.id}`"
      noun="roles"
      :listLabel="`Roles of ${row.name}`"
      chipTestId="user-more-roles"
    />
    <div v-else class="font-poppins text-role-caption italic text-neutral-text-muted">N/A</div>
  </template>
  <AppBadge
    v-else-if="field === 'isActive'"
    :value="row.isActive ? 'Active' : 'Inactive'"
    :tone="row.isActive ? 'success' : 'neutral'"
    size="sm"
  />
</template>
