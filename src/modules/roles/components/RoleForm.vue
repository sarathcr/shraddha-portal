<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import {
  AppCheckbox,
  AppFloatLabel,
  AppInputText,
  AppMultiSelect,
  AppTextarea,
  AppToggleSwitch,
  FormGrid,
  PermissionModuleCard,
} from '@/shared/components'
import { useForm, useField } from 'vee-validate'
import { roleSchema } from '@/modules/roles/schemas/roleSchema'
import type { Role } from '@/modules/roles/types/role.types'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { ModuleApiData } from '@/core/permissions/types/module.types'

const HIDDEN_ROLE_MODULE_IDS = new Set(['6', '1002'])

function buildRoleModuleOptions(apiData: ModuleApiData[]): { id: string; name: string }[] {
  const visibleModules = apiData.filter(
    (item) => !HIDDEN_ROLE_MODULE_IDS.has(String(item.id).trim()),
  )
  const nameById = new Map(visibleModules.map((item) => [String(item.id), item.module]))
  const childrenByParent = new Map<string, ModuleApiData[]>()
  const roots: ModuleApiData[] = []

  for (const item of visibleModules) {
    if (item.parentModuleId != null && nameById.has(String(item.parentModuleId).trim())) {
      const parentId = String(item.parentModuleId).trim()
      childrenByParent.set(parentId, [...(childrenByParent.get(parentId) ?? []), item])
    } else {
      roots.push(item)
    }
  }

  const options: { id: string; name: string }[] = []
  const appendOrdered = (item: ModuleApiData): void => {
    const parentName =
      item.parentModuleName ??
      (item.parentModuleId != null ? nameById.get(String(item.parentModuleId).trim()) : null)
    options.push({
      id: String(item.id),
      name: parentName ? `${parentName} › ${item.module}` : item.module,
    })
    for (const child of childrenByParent.get(String(item.id).trim()) ?? []) appendOrdered(child)
  }
  for (const root of roots) appendOrdered(root)
  // Keep the ID exclusion as a final UI-level guard; child modules remain available.
  return options.filter((option) => !HIDDEN_ROLE_MODULE_IDS.has(option.id.trim()))
}

const props = defineProps<{
  initialData?: Role | null
  isSaving?: boolean
}>()

const emit = defineEmits<{
  (e: 'submit', payload: Role): void
  (e: 'cancel'): void
}>()

const validationSchema = computed(() =>
  props.initialData ? roleSchema.omit(['modulePermissions']) : roleSchema,
)

const { handleSubmit, errors, resetForm, setValues, setFieldValue } = useForm<Role>({
  validationSchema,
  initialValues: {
    id: '',
    roleName: '',
    description: '',
    modulePermissions: [],
    isActive: false,
    isEligibleApprover: false,
  },
  validateOnMount: false,
})

const { value: roleName } = useField<string>('roleName')
const { value: description } = useField<string>('description')
const selectedModules = ref<string[]>([])
const modulePermissions = ref<Record<string, string[]>>({})
const { value: isActive } = useField<boolean>('isActive')
const { value: isEligibleApprover } = useField<boolean>('isEligibleApprover')
const isSubmitted = ref(false)
const permissionOptions = ['READ', 'CREATE', 'UPDATE', 'DELETE']

// Checked when every selected module has every permission
const allPermissionsSelected = computed(
  (): boolean =>
    selectedModules.value.length > 0 &&
    selectedModules.value.every(
      (id) => (modulePermissions.value[id] ?? []).length === permissionOptions.length,
    ),
)

const toggleAllPermissions = (value: boolean | string[]): void => {
  const checked = value === true
  for (const id of selectedModules.value) {
    modulePermissions.value[id] = checked ? [...permissionOptions] : []
  }
}

const permissionStore = usePermissionStore()
const modules = ref<{ id: string; name: string }[]>([])
const loadingModules = ref(true)

function loadPermissionsForEdit(roleData: Role): void {
  const selected: string[] = []
  const permissionsRecord: Record<string, string[]> = {}

  if (roleData.modulePermissions) {
    roleData.modulePermissions.forEach((mp) => {
      const moduleId = String(mp.moduleId)
      selected.push(moduleId)
      permissionsRecord[moduleId] = mp.permissions.map((p) => p.toUpperCase())
    })
  }

  selectedModules.value = selected
  modulePermissions.value = permissionsRecord
  setValues(roleData)
}

async function loadModules(): Promise<void> {
  loadingModules.value = true
  try {
    const apiData = await permissionStore.fetchAvailableModules(true)
    modules.value = buildRoleModuleOptions(apiData)
  } catch (error) {
    console.error('Failed to load modules:', error)
  } finally {
    loadingModules.value = false
  }
}
onMounted(() => {
  loadModules().catch((err) => console.error(err))
})
watch(selectedModules, (newModules) => {
  newModules.forEach((id) => {
    if (!modulePermissions.value[id]) {
      modulePermissions.value[id] = []
    }
  })

  Object.keys(modulePermissions.value).forEach((id) => {
    if (!newModules.includes(id)) {
      delete modulePermissions.value[id]
    }
  })
})

watch(
  modulePermissions,
  (newVal) => {
    const formatted = Object.entries(newVal).map(([moduleId, perms]) => ({
      moduleId,
      permissions: perms.map((p) => p.toUpperCase()),
    }))
    setFieldValue('modulePermissions', formatted)
  },
  { deep: true },
)

const onSubmit = handleSubmit(
  (values) => {
    isSubmitted.value = true
    emit('submit', values)
  },
  (errors) => {
    isSubmitted.value = true
    console.error('Validation failed:', errors)
  },
)

const customResetForm = (): void => {
  resetForm()
  selectedModules.value = []
  modulePermissions.value = {}
}

defineExpose({
  resetForm: customResetForm,
  onSubmit,
})

watch(
  () => props.initialData,
  (newVal) => {
    if (newVal) {
      loadPermissionsForEdit(newVal)
    } else {
      customResetForm()
    }
  },
  { deep: true, immediate: true },
)
</script>
<template>
  <form @submit.prevent="onSubmit" class="pt-2">
    <fieldset :disabled="props.isSaving" class="min-w-0 border-0 p-0">
      <FormGrid>
        <div class="md:col-span-2">
          <AppFloatLabel variant="on">
            <AppInputText
              id="roleName"
              v-model="roleName"
              class="w-full"
              :class="{ '!border-red-500': errors.roleName }"
            />
            <label for="roleName">Name <span class="text-semantic-error">*</span></label>
          </AppFloatLabel>
          <small class="text-red-500">{{ errors.roleName }}</small>
        </div>

        <div class="md:col-span-2">
          <AppFloatLabel variant="on">
            <AppTextarea
              id="description"
              v-model="description"
              rows="4"
              class="block w-full"
              :class="{ '!border-red-500': errors.description }"
            />
            <label for="description">Description <span class="text-semantic-error">*</span></label>
          </AppFloatLabel>
          <small class="text-red-500">{{ errors.description }}</small>
        </div>
        <div v-if="!props.initialData" class="md:col-span-2">
          <AppFloatLabel v-if="!loadingModules" variant="on">
            <AppMultiSelect
              v-model="selectedModules"
              inputId="modules"
              :options="modules"
              optionLabel="name"
              optionValue="id"
              filter
              class="w-full"
              display="chip"
              :maxSelectedLabels="3"
            />
            <label for="modules">Module <span class="text-semantic-error">*</span></label>
          </AppFloatLabel>
        </div>
        <div
          v-if="!props.initialData && selectedModules.length"
          class="flex flex-col gap-3 md:col-span-2"
        >
          <div class="flex items-center gap-2">
            <AppCheckbox
              inputId="select-all-permissions"
              binary
              :modelValue="allPermissionsSelected"
              @update:modelValue="toggleAllPermissions"
            />
            <label
              for="select-all-permissions"
              class="cursor-pointer font-poppins text-role-label text-neutral-text"
            >
              Select all permissions
            </label>
          </div>
          <PermissionModuleCard
            v-for="moduleId in selectedModules"
            :key="moduleId"
            :module-id="moduleId"
            :title="modules.find((module) => module.id === moduleId)?.name ?? moduleId"
            :permissions="permissionOptions"
            v-model="modulePermissions[moduleId]"
          />
        </div>
        <small
          v-if="!props.initialData && errors.modulePermissions && isSubmitted"
          class="text-red-500 md:col-span-2"
          >{{ errors.modulePermissions }}</small
        >
        <div>
          <div>
            <label for="isActive">Status</label>
          </div>
          <AppToggleSwitch v-model="isActive" :class="{ 'p-invalid': errors.isActive }" />
          <small v-if="errors.isActive" class="left-3 pt-0.5 text-red-500">
            {{ errors.isActive }}
          </small>
        </div>
        <div>
          <div>
            <label for="isEligibleApprover">Eligible Approver</label>
          </div>
          <AppToggleSwitch
            inputId="isEligibleApprover"
            data-testid="eligible-approver-toggle"
            v-model="isEligibleApprover"
          />
        </div>
      </FormGrid>
    </fieldset>
  </form>
</template>
<style></style>
