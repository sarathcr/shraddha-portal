<script setup lang="ts">
import type { ColumnDef } from '@/shared/types/baseTable.types'
import AppDatePicker from './AppDatePicker.vue'
import AppMultiSelect from './AppMultiSelect.vue'
import AppSelect from './AppSelect.vue'
import AppInputText from './AppInputText.vue'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const modelValue = defineModel<any>()

defineProps<{
  col: ColumnDef
}>()

const emit = defineEmits<{
  (e: 'filter'): void
}>()

const toggleOptions = [
  { label: 'Active', value: true },
  { label: 'Inactive', value: false },
]
</script>

<template>
  <AppDatePicker
    v-if="col.useDateFilter"
    v-model="modelValue"
    dateFormat="yy-mm-dd"
    placeholder="Select date"
    class="p-column-filter text-shr-xs font-poppins w-full"
    @change="emit('filter')"
  />
  <AppMultiSelect
    v-else-if="col.filterOption && col.options && col.useMultiSelect"
    v-model="modelValue"
    :options="col.options"
    optionLabel="label"
    optionValue="value"
    placeholder="Any"
    class="p-column-filter text-shr-xs font-poppins w-full"
    @change="emit('filter')"
  />
  <AppSelect
    v-else-if="col.filterOption && col.options"
    v-model="modelValue"
    :options="col.options"
    optionLabel="label"
    optionValue="value"
    placeholder="Select One"
    class="p-column-filter text-shr-xs font-poppins w-full"
    :showClear="true"
    @change="emit('filter')"
  />
  <AppSelect
    v-else-if="col.useToggle"
    v-model="modelValue"
    :options="toggleOptions"
    optionLabel="label"
    optionValue="value"
    placeholder="Select Status"
    class="p-column-filter text-shr-xs font-poppins w-full"
    :showClear="true"
    @change="emit('filter')"
  />
  <AppInputText
    v-else
    v-model="modelValue"
    type="text"
    placeholder="Search..."
    class="p-column-filter text-shr-xs font-poppins w-full"
    @input="emit('filter')"
  />
</template>
