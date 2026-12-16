<script setup lang="ts">
import { computed } from 'vue'
import AppFloatLabel from './AppFloatLabel.vue'
import AppInputText from './AppInputText.vue'
import AppSelect from './AppSelect.vue'
import AppMultiSelect from './AppMultiSelect.vue'
import AppDatePicker from './AppDatePicker.vue'
import AppBadge from './AppBadge.vue'
import type { FilterFieldConfig, FilterValue } from '@/shared/types/advancedFilter.types'

type DateModel = Date | (Date | null)[] | null

const props = defineProps<{
  field: FilterFieldConfig
  modelValue: FilterValue
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: FilterValue): void
}>()

const inputId = computed(() => `adv-filter-${props.field.key}`)
const optionLabel = computed(() => props.field.optionLabel ?? 'label')
const optionValue = computed(() => props.field.optionValue ?? 'value')
const dateFormat = computed(() => props.field.dateFormat ?? 'dd/mm/yy')
// Two columns only once the drawer body is 640px wide (container query on the body)
const spanClass = computed(() => (props.field.colSpan === 2 ? '@min-[40rem]:col-span-2' : ''))

// Each control only ever receives values of its own type
const textValue = computed(() => props.modelValue as string | null)
const dateValue = computed(() => props.modelValue as DateModel)
const selectedEventType = computed(() => {
  if (props.field.key !== 'eventTypeName') return null
  return (props.field.options ?? []).find((option) =>
    typeof option === 'object' && option !== null && 'value' in option
      ? String(option.value) === String(props.modelValue ?? '')
      : false,
  ) as { label?: string; value?: string; isCustom?: boolean } | null
})

const update = (value: unknown) => emit('update:modelValue', (value ?? null) as FilterValue)
</script>

<template>
  <div :class="['min-w-0', spanClass]" data-testid="advanced-filter-field" :data-key="field.key">
    <AppFloatLabel variant="on">
      <AppInputText
        v-if="field.type === 'text'"
        :id="inputId"
        :modelValue="textValue"
        :placeholder="field.placeholder"
        :disabled="field.disabled"
        class="w-full text-shr-md"
        @update:modelValue="update"
      />
      <AppSelect
        v-else-if="field.type === 'select'"
        :inputId="inputId"
        :modelValue="modelValue"
        :options="field.options"
        :optionLabel="optionLabel"
        :optionValue="optionValue"
        :placeholder="field.placeholder"
        :disabled="field.disabled"
        :filter="field.filterable"
        showClear
        appendTo="self"
        :pt="{ overlay: { style: { maxWidth: '100%', width: '100%' } } }"
        class="w-full min-w-0 max-w-full"
        @update:modelValue="update"
      >
        <template v-if="field.key === 'eventTypeName'" #value>
          <div
            v-if="selectedEventType"
            class="flex w-full min-w-0 items-center justify-between gap-2"
          >
            <span class="min-w-0 truncate">{{ selectedEventType.label }}</span>
            <AppBadge
              :value="selectedEventType.isCustom ? 'From Request' : 'Direct Creation'"
              :tone="selectedEventType.isCustom ? 'brand' : 'neutral'"
              size="sm"
              class="shrink-0"
            />
          </div>
        </template>
        <template v-if="field.key === 'eventTypeName'" #option="slotProps">
          <div
            class="flex w-full min-w-0 max-w-full items-center justify-between gap-2 overflow-hidden py-1"
          >
            <span class="min-w-0 truncate font-poppins text-role-label text-neutral-text">
              {{ slotProps.option.label }}
            </span>
            <AppBadge
              :value="slotProps.option.isCustom ? 'From Request' : 'Direct Creation'"
              :tone="slotProps.option.isCustom ? 'brand' : 'neutral'"
              size="sm"
              class="shrink-0"
            />
          </div>
        </template>
      </AppSelect>
      <AppMultiSelect
        v-else-if="field.type === 'multiselect'"
        :inputId="inputId"
        :modelValue="modelValue"
        :options="field.options"
        :optionLabel="optionLabel"
        :optionValue="optionValue"
        :placeholder="field.placeholder"
        :disabled="field.disabled"
        :filter="field.filterable"
        :maxSelectedLabels="2"
        showClear
        class="w-full"
        @update:modelValue="update"
      />
      <AppDatePicker
        v-else
        :inputId="inputId"
        :modelValue="dateValue"
        :selectionMode="
          field.type === 'daterange' || field.type === 'datetime_range' ? 'range' : 'single'
        "
        :showTime="field.type === 'datetime' || field.type === 'datetime_range'"
        hourFormat="24"
        :dateFormat="dateFormat"
        :placeholder="field.placeholder"
        :minDate="field.minDate"
        :maxDate="field.maxDate"
        :disabled="field.disabled"
        :manualInput="false"
        showIcon
        iconDisplay="input"
        showButtonBar
        class="w-full"
        @update:modelValue="update"
      />
      <label :for="inputId" class="font-poppins text-role-label">{{ field.label }}</label>
    </AppFloatLabel>
  </div>
</template>
