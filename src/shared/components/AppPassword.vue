<script setup lang="ts">
import Password from 'primevue/password'

defineOptions({ inheritAttrs: false })

// Strength meter is opt-in (`:feedback="true"`); `fluid` stays unset so PrimeVue's own default applies
withDefaults(
  defineProps<{
    modelValue?: string
    feedback?: boolean
    toggleMask?: boolean
    fluid?: boolean
    placeholder?: string
    disabled?: boolean
    invalid?: boolean
  }>(),
  { feedback: false, fluid: undefined },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'change', event: Event): void
}>()
</script>

<template>
  <Password
    v-bind="$attrs"
    :modelValue="modelValue"
    :feedback="feedback"
    :toggleMask="toggleMask"
    :fluid="fluid"
    :placeholder="placeholder"
    :disabled="disabled"
    :invalid="invalid"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Password>
</template>
