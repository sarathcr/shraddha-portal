<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  AppFloatLabel,
  AppInputText,
  AppMultiSelect,
  AppSelect,
  AppToggleSwitch,
  FormGrid,
  PermissionModuleCard,
} from '@/shared/components'
import type {
  ModuleRolePermissionInput,
  ModuleTreeNode,
  SaveModulePayload,
} from '@/core/permissions/types/module.types'
import type { PermissionOptions } from '@/modules/roles/types/role.types'
import { fetchActiveRoles } from '@/modules/roles/composables/useRole'
import { flattenModuleTree } from '../composables/useModules'

const props = defineProps<{
  initialData?: ModuleTreeNode | null
  presetParentId?: number | null
  moduleTree: ModuleTreeNode[]
  isSaving?: boolean
}>()

const emit = defineEmits<{
  (e: 'submit', payload: SaveModulePayload): void
  (e: 'cancel'): void
}>()

const PERMISSION_OPTIONS = ['READ', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'APPROVEREJECT']

const moduleName = ref('')
const parentModuleId = ref<number | null>(null)
const isActive = ref(true)
const selectedRoleIds = ref<string[]>([])
const rolePermissionMap = ref<Record<string, string[]>>({})
const availableRoles = ref<PermissionOptions[]>([])
const loadingRoles = ref(false)
const nameError = ref('')

const isEditMode = computed(() => !!props.initialData)

function collectExcludedIds(node: ModuleTreeNode | null | undefined): Set<number> {
  const excluded = new Set<number>()
  if (!node) return excluded

  const visit = (item: ModuleTreeNode): void => {
    const idNum = Number(item.id)
    if (!Number.isNaN(idNum)) excluded.add(idNum)
    for (const child of item.subModules ?? []) {
      visit(child)
    }
  }

  visit(node)
  return excluded
}

const parentOptions = computed(() => {
  const excludedIds = collectExcludedIds(props.initialData)
  const flattened = flattenModuleTree(props.moduleTree)

  const items: { label: string; value: number | null }[] = [
    { label: 'None (Top-level Module)', value: null },
  ]

  for (const item of flattened) {
    const numericId = Number(item.node.id)
    if (Number.isNaN(numericId) || excludedIds.has(numericId)) continue
    if (item.node.isActive === false || item.hasInactiveAncestor) {
      if (parentModuleId.value !== numericId) continue
    }
    const prefix = item.depth > 0 ? `${'\u00A0'.repeat(item.depth * 3)}↳ ` : ''
    items.push({
      label: `${prefix}${item.node.module}`,
      value: numericId,
    })
  }

  return items
})

const optionalRoleOptions = computed(() =>
  availableRoles.value.filter((role) => role.label.trim().toLowerCase() !== 'adminhr'),
)

watch(selectedRoleIds, (newRoleIds) => {
  for (const roleId of newRoleIds) {
    if (!rolePermissionMap.value[roleId]) {
      rolePermissionMap.value[roleId] = ['READ']
    }
  }
  for (const existingId of Object.keys(rolePermissionMap.value)) {
    if (!newRoleIds.includes(existingId)) {
      delete rolePermissionMap.value[existingId]
    }
  }
})

watch(
  () => [props.initialData, props.presetParentId] as const,
  ([initial, presetParent]) => {
    nameError.value = ''
    if (initial) {
      moduleName.value = initial.module
      parentModuleId.value = initial.parentModuleId ?? null
      isActive.value = initial.isActive !== false
    } else {
      moduleName.value = ''
      parentModuleId.value = presetParent ?? null
      isActive.value = true
    }
    selectedRoleIds.value = []
    rolePermissionMap.value = {}
  },
  { immediate: true },
)

const loadRoles = async (): Promise<void> => {
  loadingRoles.value = true
  try {
    availableRoles.value = await fetchActiveRoles()
  } finally {
    loadingRoles.value = false
  }
}

onMounted(() => {
  void loadRoles()
})

const onSubmit = (): void => {
  const trimmed = moduleName.value.trim()
  if (!trimmed) {
    nameError.value = 'Module name is required.'
    return
  }
  if (trimmed.length > 150) {
    nameError.value = 'Module name cannot exceed 150 characters.'
    return
  }
  nameError.value = ''

  let rolePermissions: ModuleRolePermissionInput[] | null = null
  if (!isEditMode.value && selectedRoleIds.value.length > 0) {
    const entries = selectedRoleIds.value
      .map((roleId) => ({
        roleId: Number(roleId),
        permissions: rolePermissionMap.value[roleId] ?? [],
      }))
      .filter((entry) => !Number.isNaN(entry.roleId) && entry.permissions.length > 0)

    if (entries.length > 0) {
      rolePermissions = entries
    }
  }

  emit('submit', {
    module: trimmed,
    parentModuleId: parentModuleId.value,
    isActive: isActive.value,
    rolePermissions,
  })
}

defineExpose({
  onSubmit,
})
</script>

<template>
  <form @submit.prevent="onSubmit" class="pt-2">
    <fieldset :disabled="props.isSaving" class="min-w-0 border-0 p-0">
      <FormGrid>
        <div class="md:col-span-2">
          <AppFloatLabel variant="on">
            <AppInputText
              id="moduleNameInput"
              :model-value="moduleName"
              class="w-full"
              :class="{ '!border-red-500': !!nameError }"
              maxlength="150"
              @update:model-value="moduleName = $event ?? ''"
            />
            <label for="moduleNameInput">
              Module / Sub-module Name <span class="text-semantic-error">*</span>
            </label>
          </AppFloatLabel>
          <small v-if="nameError" class="text-red-500">{{ nameError }}</small>
          <p class="mt-1 font-poppins text-role-caption text-neutral-text-muted">
            Use a unique identifier name (e.g. FundCollection, Expenses, BalanceSheet).
          </p>
        </div>

        <div class="md:col-span-2">
          <AppFloatLabel variant="on">
            <AppSelect
              inputId="parentModuleSelect"
              :model-value="parentModuleId"
              :options="parentOptions"
              optionLabel="label"
              optionValue="value"
              class="w-full"
              @update:model-value="parentModuleId = $event == null ? null : Number($event)"
            />
            <label for="parentModuleSelect">Parent Module (Optional)</label>
          </AppFloatLabel>
        </div>

        <div class="md:col-span-2 flex items-center gap-3">
          <label for="moduleStatusToggle" class="font-poppins text-role-label text-neutral-text">
            Active
          </label>
          <AppToggleSwitch inputId="moduleStatusToggle" v-model="isActive" />
        </div>

        <div
          class="md:col-span-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 font-poppins text-role-caption text-blue-800"
        >
          <strong>AdminHR</strong> automatically receives full CRUD permissions
          (<code>CREATE</code>, <code>READ</code>, <code>UPDATE</code>, <code>DELETE</code>) on
          every newly created module or sub-module.
        </div>

        <template v-if="!isEditMode">
          <div class="md:col-span-2">
            <AppFloatLabel variant="on">
              <AppMultiSelect
                :model-value="selectedRoleIds"
                inputId="initialRolesSelect"
                :options="optionalRoleOptions"
                optionLabel="label"
                optionValue="value"
                :loading="loadingRoles"
                filter
                display="chip"
                class="w-full"
                @update:model-value="
                  selectedRoleIds = Array.isArray($event) ? $event.map(String) : []
                "
              />
              <label for="initialRolesSelect">
                Assign Initial Permissions to Additional Roles (Optional)
              </label>
            </AppFloatLabel>
          </div>

          <div v-if="selectedRoleIds.length" class="flex flex-col gap-3 md:col-span-2">
            <PermissionModuleCard
              v-for="roleId in selectedRoleIds"
              :key="roleId"
              :module-id="`new-module-role-${roleId}`"
              :title="
                optionalRoleOptions.find((r) => String(r.value) === String(roleId))?.label ??
                `Role ${roleId}`
              "
              :permissions="PERMISSION_OPTIONS"
              :model-value="rolePermissionMap[roleId] ?? []"
              @update:model-value="rolePermissionMap[roleId] = $event"
            />
          </div>
        </template>
      </FormGrid>
    </fieldset>
  </form>
</template>
