<script setup lang="ts">
import { computed } from 'vue'
import Select from 'primevue/select'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  modelValue?: unknown
  options?: unknown[]
  optionLabel?: string | ((option: unknown) => string)
  optionValue?: string | ((option: unknown) => unknown)
  placeholder?: string
  disabled?: boolean
  loading?: boolean
  /**
   * Matches the AppButton size of the same name, for selects in toolbars next to buttons.
   * Leave unset to keep the default form-field size.
   */
  size?: 'small' | 'normal'
}>()

// PrimeVue's unlayered theme CSS outranks Tailwind utilities, so the size classes need !important
const SIZE_CLASSES = {
  small: { root: '!h-8', label: 'font-poppins text-role-caption text-neutral-text' },
  normal: { root: '!h-9 sm:!h-10', label: 'font-poppins text-role-label text-neutral-text' },
} as const

const sizeClass = computed(() =>
  props.size ? `app-select--${props.size} ${SIZE_CLASSES[props.size].root}` : undefined,
)
const sizePt = computed(() =>
  props.size ? { label: { class: SIZE_CLASSES[props.size].label } } : undefined,
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: unknown): void
  (e: 'change', event: unknown): void
}>()
</script>

<template>
  <Select
    v-bind="$attrs"
    :modelValue="modelValue"
    :options="options"
    :optionLabel="optionLabel"
    :optionValue="optionValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :loading="loading"
    :class="sizeClass"
    :pt="sizePt"
    :pt-options="{ mergeProps: true }"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Select>
</template>
