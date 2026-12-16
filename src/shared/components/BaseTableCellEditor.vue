<script setup lang="ts">
import type { ColumnDef } from '@/shared/types/baseTable.types'
import AppDatePicker from './AppDatePicker.vue'
import AppInputText from './AppInputText.vue'
import AppMultiSelect from './AppMultiSelect.vue'
import AppSelect from './AppSelect.vue'
import AppToggleSwitch from './AppToggleSwitch.vue'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const modelValue = defineModel<any>()

defineProps<{
  col: ColumnDef
  statusOptions?: { label: string; value: string }[]
  multiSelectOption?: { label: string; value: string }[]
}>()
</script>

<template>
  <AppInputText
    v-if="col.type === 'text' || !col.type"
    v-model="modelValue"
    class="w-full text-shr-xs font-poppins"
  />
  <AppDatePicker
    v-else-if="col.type === 'date'"
    v-model="modelValue"
    dateFormat="yy-mm-dd"
    showIcon
    class="w-full text-shr-xs font-poppins"
  />
  <AppSelect
    v-else-if="col.type === 'select'"
    v-model="modelValue"
    :options="col.options || statusOptions"
    optionLabel="label"
    optionValue="value"
    class="w-full text-shr-xs font-poppins"
  />
  <AppMultiSelect
    v-else-if="col.type === 'multi-select'"
    v-model="modelValue"
    :options="col.options || multiSelectOption"
    optionLabel="label"
    optionValue="value"
    class="w-full text-shr-xs font-poppins"
  />
  <AppToggleSwitch v-else-if="col.type === 'toggle'" v-model="modelValue" />
</template>
