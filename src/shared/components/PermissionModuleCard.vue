<script setup lang="ts">
import { computed } from 'vue'
import AppCheckbox from './AppCheckbox.vue'
import { formatModuleName, formatPermissionLabel } from '@/shared/utils/permissionLabels'

const props = defineProps<{
  moduleId: string
  title: string
  permissions: string[]
  modelValue: string[]
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
}>()

const selectedCount = computed(() => props.modelValue.length)

const updatePermissions = (value: boolean | string[]): void => {
  if (Array.isArray(value)) emit('update:modelValue', value)
}
</script>

<template>
  <section class="overflow-hidden rounded-lg border border-neutral-divider bg-white hover:bg-white">
    <header
      class="flex items-center justify-between border-b border-neutral-divider bg-neutral-background px-3 py-2"
    >
      <h4 class="font-poppins text-role-label text-neutral-text">{{ formatModuleName(title) }}</h4>
      <span class="font-poppins text-role-caption text-neutral-text-secondary">
        {{ selectedCount }}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-3 py-2.5">
      <div
        v-for="permission in permissions"
        :key="permission"
        class="flex items-center gap-2"
        :class="{ 'permission-control-disabled': disabled }"
      >
        <AppCheckbox
          :inputId="`${moduleId}-${permission}`"
          :modelValue="modelValue"
          :value="permission"
          :disabled="disabled"
          @update:modelValue="updatePermissions"
        />
        <label
          :for="`${moduleId}-${permission}`"
          class="font-poppins text-role-label text-neutral-text"
          :class="disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
        >
          {{ formatPermissionLabel(permission) }}
        </label>
      </div>
    </div>
  </section>
</template>

<style scoped>
:deep(.permission-control-disabled),
:deep(.permission-control-disabled *) {
  cursor: not-allowed !important;
}
</style>
