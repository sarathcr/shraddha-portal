<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  AccordionRow,
  AppButton,
  AppToggleSwitch,
  PermissionModuleCard,
  RecordActionMenu,
} from '@/shared/components'
import type { Role } from '@/modules/roles/types/role.types'
import { getPermissionOptions } from '../composables/useRolePermissionsDraft'
import { isSuperAdminRole } from '@/shared/utils/roleBadge'

const SUPER_ADMIN_ROLE_LOCKED_REASON = 'The Super Admin role cannot be edited or deleted'
const HIDDEN_MAIN_PERMISSION_MODULE_IDS = new Set(['6', '1002'])

export interface RolePermissionCardItem {
  moduleId: string
  moduleName: string
  parentModuleId?: number | null
  parentModuleName?: string | null
  permissions: string[]
}

const props = defineProps<{
  role: Role
  isExpanded: boolean
  canUpdate: boolean
  canDelete: boolean
  canViewHistory: boolean
  isSavingPermissions: boolean
  permissionsChanged: boolean
  permissionModules: RolePermissionCardItem[]
}>()

// The Super Admin role is read-only: no edit, delete, status change or permission change
const lockedReason = computed((): string | undefined =>
  isSuperAdminRole(props.role.roleName) ? SUPER_ADMIN_ROLE_LOCKED_REASON : undefined,
)
const canEditRole = computed((): boolean => props.canUpdate && !lockedReason.value)

const parentIdsWithChildren = computed(() => {
  const ids = new Set<string>()
  for (const mod of props.permissionModules) {
    if (mod.parentModuleId != null) {
      ids.add(String(mod.parentModuleId))
    }
  }
  return ids
})

const standaloneModules = computed(() => {
  const presentIds = new Set(props.permissionModules.map((m) => m.moduleId))
  return props.permissionModules.filter((m) => {
    const isParentWithChildren = parentIdsWithChildren.value.has(m.moduleId)
    const hasParentInList = m.parentModuleId != null && presentIds.has(String(m.parentModuleId))
    return !isParentWithChildren && !hasParentInList
  })
})

const hierarchicalGroups = computed(() => {
  const childrenByParent = new Map<string, RolePermissionCardItem[]>()
  for (const mod of props.permissionModules) {
    if (mod.parentModuleId != null) {
      const parentKey = String(mod.parentModuleId)
      const existing = childrenByParent.get(parentKey) ?? []
      existing.push(mod)
      childrenByParent.set(parentKey, existing)
    }
  }

  return props.permissionModules
    .filter((m) => parentIdsWithChildren.value.has(m.moduleId))
    .map((parent) => ({
      parent,
      children: childrenByParent.get(parent.moduleId) ?? [],
    }))
})

const emit = defineEmits<{
  (e: 'toggle-expand'): void
  (e: 'status-toggle', value: boolean): void
  (e: 'edit'): void
  (e: 'delete'): void
  (e: 'view-history'): void
  (e: 'save-permissions'): void
  (e: 'update-permissions', payload: { moduleId: string; permissions: string[] }): void
}>()

// PrimeVue's ToggleSwitch flips its own state on click. When the role's status does not
// change (inactivation awaiting confirmation, cancelled, or failed), re-sync the switch
// from `role.isActive` so it never shows a status the role does not have.
const displayedStatus = ref(props.role.isActive)
watch(
  () => props.role.isActive,
  (isActive) => (displayedStatus.value = isActive),
)

const onStatusChange = async (value: boolean): Promise<void> => {
  displayedStatus.value = value
  emit('status-toggle', value)
  await nextTick()
  displayedStatus.value = props.role.isActive
}
</script>

<template>
  <AccordionRow
    :expanded="isExpanded"
    :panel-id="`role-permissions-${role.id}`"
    :toggle-label="`${isExpanded ? 'Hide' : 'Show'} permissions for ${role.roleName}`"
    :panel-label="`${role.roleName} permissions`"
    :is-active="role.isActive"
    @toggle="emit('toggle-expand')"
  >
    <template #title>
      <span
        class="truncate font-poppins text-role-card-title font-semibold text-neutral-text hover:text-brand-primary"
      >
        {{ role.roleName }}
      </span>
      <span
        class="max-w-full rounded-shr-pill bg-neutral-background px-shr-sm py-shr-xs font-poppins text-role-label font-normal text-neutral-text-secondary"
      >
        {{ role.description || 'No description provided.' }}
      </span>
    </template>

    <template #actions>
      <AppToggleSwitch
        v-if="canUpdate"
        :modelValue="displayedStatus"
        :disabled="!!lockedReason"
        :title="lockedReason"
        :aria-label="`Set ${role.roleName} ${role.isActive ? 'inactive' : 'active'}`"
        @update:modelValue="onStatusChange"
      />
      <RecordActionMenu
        :title="`Actions for ${role.roleName}`"
        :can-update="canUpdate"
        :can-view-history="canViewHistory"
        :can-delete="canDelete"
        :edit-disabled-reason="lockedReason"
        :delete-disabled-reason="lockedReason"
        @edit="emit('edit')"
        @history="emit('view-history')"
        @delete="emit('delete')"
      />
    </template>

    <div class="mb-shr-md flex flex-wrap items-center justify-between gap-shr-sm">
      <div>
        <h3 class="font-poppins text-role-label text-neutral-text">Permissions</h3>
      </div>
      <AppButton
        v-if="canEditRole"
        :label="isSavingPermissions ? 'Saving…' : 'Save Permissions'"
        :icon="isSavingPermissions ? undefined : 'pi pi-check'"
        size="small"
        :disabled="!permissionsChanged || isSavingPermissions"
        :loading="isSavingPermissions"
        :aria-label="`Save permissions for ${role.roleName}`"
        @click="emit('save-permissions')"
      />
    </div>
    <div v-if="permissionModules.length" class="flex flex-col gap-shr-lg">
      <div
        v-if="standaloneModules.length"
        class="grid grid-cols-1 gap-shr-md sm:grid-cols-2 xl:grid-cols-3"
      >
        <PermissionModuleCard
          v-for="module in standaloneModules"
          :key="module.moduleId"
          :module-id="`role-${role.id}-${module.moduleId}`"
          :title="
            module.parentModuleName
              ? `${module.parentModuleName} › ${module.moduleName}`
              : module.moduleName
          "
          :permissions="getPermissionOptions(module.permissions)"
          :model-value="module.permissions"
          :disabled="!canEditRole || isSavingPermissions"
          @update:model-value="
            emit('update-permissions', { moduleId: module.moduleId, permissions: $event })
          "
        />
      </div>

      <section
        v-for="group in hierarchicalGroups"
        :key="group.parent.moduleId"
        class="rounded-lg border border-neutral-divider bg-neutral-background/40 p-shr-md"
      >
        <div class="mb-shr-sm flex items-center justify-between gap-2">
          <h4 class="font-poppins text-role-label font-semibold text-neutral-text">
            {{ group.parent.moduleName }}
            <span class="ml-1 font-normal text-neutral-text-muted">
              ({{ group.children.length }} sub-module{{ group.children.length > 1 ? 's' : '' }})
            </span>
          </h4>
        </div>
        <div class="grid grid-cols-1 gap-shr-md sm:grid-cols-2 xl:grid-cols-3">
          <PermissionModuleCard
            v-if="!HIDDEN_MAIN_PERMISSION_MODULE_IDS.has(group.parent.moduleId)"
            :module-id="`role-${role.id}-${group.parent.moduleId}`"
            :title="`${group.parent.moduleName} (Main)`"
            :permissions="getPermissionOptions(group.parent.permissions)"
            :model-value="group.parent.permissions"
            :disabled="!canEditRole || isSavingPermissions"
            @update:model-value="
              emit('update-permissions', { moduleId: group.parent.moduleId, permissions: $event })
            "
          />
          <PermissionModuleCard
            v-for="child in group.children"
            :key="child.moduleId"
            :module-id="`role-${role.id}-${child.moduleId}`"
            :title="child.moduleName"
            :permissions="getPermissionOptions(child.permissions)"
            :model-value="child.permissions"
            :disabled="!canEditRole || isSavingPermissions"
            @update:model-value="
              emit('update-permissions', { moduleId: child.moduleId, permissions: $event })
            "
          />
        </div>
      </section>
    </div>
    <p
      v-else
      class="rounded-lg border border-dashed border-neutral-border bg-white px-shr-md py-shr-lg font-poppins text-role-caption text-neutral-text-muted hover:bg-white"
    >
      No permissions are configured for this role yet.
    </p>
  </AccordionRow>
</template>
