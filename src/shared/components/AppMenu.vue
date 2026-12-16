<script setup lang="ts">
import { ref } from 'vue'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'

export type { MenuItem }

defineOptions({ inheritAttrs: false })

defineProps<{
  model?: MenuItem[]
  popup?: boolean
}>()

const menuRef = ref<InstanceType<typeof Menu> | null>(null)

const toggle = (event: Event): void => {
  menuRef.value?.toggle(event)
}

const show = (event: Event): void => {
  menuRef.value?.show(event)
}

const hide = (): void => {
  menuRef.value?.hide()
}

defineExpose({
  toggle,
  show,
  hide,
  menuRef,
})
</script>

<template>
  <Menu ref="menuRef" v-bind="$attrs" :model="model" :popup="popup">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Menu>
</template>
