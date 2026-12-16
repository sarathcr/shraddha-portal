<script setup lang="ts">
import Toast from 'primevue/toast'

defineOptions({ inheritAttrs: false })

defineProps<{
  position?:
    | 'top-right'
    | 'top-left'
    | 'bottom-right'
    | 'bottom-left'
    | 'top-center'
    | 'bottom-center'
    | 'center'
  group?: string
}>()

// PrimeVue only pauses the life timer on hover when these handlers are provided.
// No-op defaults keep the toast visible while hovered and resume the timer on leave.
// Consumers can still override them via $attrs.
const keepOpenOnHover = () => {}
</script>

<template>
  <Toast
    :on-mouse-enter="keepOpenOnHover"
    :on-mouse-leave="keepOpenOnHover"
    v-bind="$attrs"
    :position="position"
    :group="group"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Toast>
</template>
