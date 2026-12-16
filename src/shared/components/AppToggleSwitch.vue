<script setup lang="ts">
import ToggleSwitch from 'primevue/toggleswitch'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue?: boolean
  disabled?: boolean
  invalid?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'change', event: Event): void
}>()
</script>

<template>
  <ToggleSwitch
    v-bind="$attrs"
    class="app-toggle-switch"
    :modelValue="modelValue"
    :disabled="disabled"
    :invalid="invalid"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  />
</template>

<style scoped>
/* Disabled (e.g. locked role, no permission): show it cannot be clicked. PrimeVue turns
   pointer events off on disabled controls, which also hides the cursor and the title tooltip,
   so hover is turned back on; the input stays disabled, so clicks still do nothing. */
:global(.app-toggle-switch.p-disabled),
:global(.app-toggle-switch.p-disabled *) {
  pointer-events: auto !important;
  cursor: not-allowed !important;
}
</style>
