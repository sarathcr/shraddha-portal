<script setup lang="ts">
import Dialog from 'primevue/dialog'

defineOptions({ inheritAttrs: false })

// Vue treats an omitted boolean prop as false, so PrimeVue's `true` defaults must be restated
withDefaults(
  defineProps<{
    visible?: boolean
    header?: string
    modal?: boolean
    closable?: boolean
    dismissableMask?: boolean
    closeOnEscape?: boolean
    position?:
      | 'center'
      | 'top'
      | 'bottom'
      | 'left'
      | 'right'
      | 'topleft'
      | 'topright'
      | 'bottomleft'
      | 'bottomright'
    breakpoints?: Record<string, string>
  }>(),
  {
    modal: undefined,
    closable: true,
    dismissableMask: false,
    closeOnEscape: true,
  },
)

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'hide'): void
  (e: 'show'): void
}>()
</script>

<template>
  <Dialog
    v-bind="$attrs"
    :visible="visible"
    :header="header"
    :modal="modal"
    :closable="closable"
    :dismissableMask="dismissableMask"
    :closeOnEscape="closeOnEscape"
    :position="position"
    :breakpoints="breakpoints"
    @update:visible="emit('update:visible', $event)"
    @hide="emit('hide')"
    @show="emit('show')"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Dialog>
</template>
