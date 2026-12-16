<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import DatePicker from 'primevue/datepicker'
import { MidnightDatePicker } from './midnightDatePicker'

defineOptions({ inheritAttrs: false })

// `fluid` stays unset unless passed, so PrimeVue's own full-width default applies
const props = withDefaults(
  defineProps<{
    modelValue?: Date | Date[] | (Date | null)[] | string | string[] | null
    dateFormat?: string
    placeholder?: string
    showIcon?: boolean
    iconDisplay?: 'button' | 'input'
    minDate?: Date
    maxDate?: Date
    disabled?: boolean
    invalid?: boolean
    selectionMode?: 'single' | 'multiple' | 'range'
    showTime?: boolean
    hourFormat?: '12' | '24'
    fluid?: boolean
    showClear?: boolean
    /** With `showTime`, an empty picker starts at 00:00:00 rather than the current time. */
    defaultMidnight?: boolean
  }>(),
  { fluid: undefined },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: unknown): void
  (e: 'change', event: unknown): void
}>()

const picker = ref<InstanceType<typeof DatePicker>>()

// PrimeVue has no prop for the default time: it copies the clock whenever the value is empty
function resetEmptyTime() {
  if (!props.defaultMidnight || props.modelValue || !picker.value) return
  Object.assign(picker.value, { currentHour: 0, currentMinute: 0, currentSecond: 0, pm: false })
}

onMounted(resetEmptyTime)
// Post flush, so this runs after PrimeVue has reacted to the new value
watch(() => props.modelValue, resetEmptyTime, { flush: 'post' })
</script>

<template>
  <component
    :is="props.defaultMidnight ? MidnightDatePicker : DatePicker"
    ref="picker"
    v-bind="$attrs"
    :modelValue="props.modelValue as any"
    :dateFormat="props.dateFormat"
    :placeholder="props.placeholder"
    :showIcon="props.showIcon"
    :iconDisplay="props.iconDisplay"
    :minDate="props.minDate"
    :maxDate="props.maxDate"
    :disabled="props.disabled"
    :invalid="props.invalid"
    :selectionMode="props.selectionMode"
    :showTime="props.showTime"
    :hourFormat="props.hourFormat"
    :fluid="props.fluid"
    :showClear="props.showClear"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </component>
</template>
