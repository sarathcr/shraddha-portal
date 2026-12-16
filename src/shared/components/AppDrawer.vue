<script setup lang="ts">
import Drawer from 'primevue/drawer'

defineOptions({ inheritAttrs: false })

// Vue treats an omitted boolean prop as false, so PrimeVue's `true` defaults must be restated
withDefaults(
  defineProps<{
    visible?: boolean
    position?: 'left' | 'right' | 'top' | 'bottom' | 'full'
    header?: string
    dismissable?: boolean
    showCloseIcon?: boolean
    modal?: boolean
  }>(),
  {
    dismissable: true,
    showCloseIcon: true,
    modal: true,
  },
)

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'hide'): void
  (e: 'show'): void
}>()
</script>

<template>
  <Drawer
    v-bind="$attrs"
    :visible="visible"
    :position="position"
    :header="header"
    :dismissable="dismissable"
    :showCloseIcon="showCloseIcon"
    :modal="modal"
    @update:visible="emit('update:visible', $event)"
    @hide="emit('hide')"
    @show="emit('show')"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Drawer>
</template>
