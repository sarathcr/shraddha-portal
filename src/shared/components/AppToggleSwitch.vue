<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  modelValue?: boolean
  disabled?: boolean
  invalid?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'change', event: MouseEvent): void
}>()

const toggle = (event: MouseEvent): void => {
  if (props.disabled) return
  const nextValue = !props.modelValue
  emit('update:modelValue', nextValue)
  emit('change', event)
}
</script>

<template>
  <button
    v-bind="$attrs"
    type="button"
    role="switch"
    class="app-toggle-switch"
    :class="{ 'app-toggle-switch-disabled': disabled }"
    :aria-checked="props.modelValue ? 'true' : 'false'"
    :aria-invalid="invalid ? 'true' : undefined"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="app-toggle-switch-track">
      <span class="app-toggle-switch-handle" />
    </span>
  </button>
</template>

<style scoped>
.app-toggle-switch {
  display: inline-flex;
  width: 2.5rem;
  height: 1.5rem;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  cursor: pointer;
}

.app-toggle-switch-track {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 9999px;
  background: #cbd5e1;
  transition:
    background-color 120ms ease,
    border-color 120ms ease;
}

.app-toggle-switch-handle {
  position: absolute;
  top: 50%;
  left: 0.25rem;
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  background: #ffffff;
  transform: translateY(-50%);
  transition: left 120ms ease;
}

.app-toggle-switch[aria-checked='true'] .app-toggle-switch-track {
  border-color: var(--color-brand-primary);
  background: var(--color-brand-primary);
}

.app-toggle-switch[aria-checked='true'] .app-toggle-switch-handle {
  left: 1.25rem;
}

.app-toggle-switch:not(:disabled):not([aria-checked='true']):hover .app-toggle-switch-track {
  border-color: #94a3b8;
  background: #94a3b8;
}

.app-toggle-switch:not(:disabled)[aria-checked='true']:hover .app-toggle-switch-track {
  border-color: var(--color-brand-primary-hover);
  background: var(--color-brand-primary-hover);
}

.app-toggle-switch:not(:disabled):hover .app-toggle-switch-handle {
  box-shadow: 0 0 0 0.25rem color-mix(in srgb, var(--color-brand-primary) 12%, transparent);
}

.app-toggle-switch:not(:disabled):focus-visible {
  outline: 2px solid color-mix(in srgb, var(--color-brand-primary) 28%, transparent);
  outline-offset: 2px;
}

.app-toggle-switch:not(:disabled):focus-visible .app-toggle-switch-track {
  border-color: var(--color-brand-primary);
}

.app-toggle-switch-disabled,
.app-toggle-switch-disabled:hover,
.app-toggle-switch-disabled:focus-visible,
.app-toggle-switch-disabled * {
  cursor: not-allowed !important;
}

.app-toggle-switch-disabled .app-toggle-switch-track,
.app-toggle-switch-disabled:hover .app-toggle-switch-track,
.app-toggle-switch-disabled:focus-visible .app-toggle-switch-track,
.app-toggle-switch-disabled[aria-checked='true'] .app-toggle-switch-track,
.app-toggle-switch-disabled[aria-checked='true']:hover .app-toggle-switch-track {
  border-color: #8793c3 !important;
  background: #8793c3 !important;
}

.app-toggle-switch-disabled:not([aria-checked='true']) .app-toggle-switch-track,
.app-toggle-switch-disabled:not([aria-checked='true']):hover .app-toggle-switch-track {
  border-color: #cbd5e1 !important;
  background: #cbd5e1 !important;
}

.app-toggle-switch-disabled .app-toggle-switch-handle,
.app-toggle-switch-disabled:hover .app-toggle-switch-handle {
  background: #ffffff !important;
  box-shadow: none !important;
}
</style>
