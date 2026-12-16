<script setup lang="ts">
import { ref } from 'vue'
import Popover from 'primevue/popover'

defineOptions({ inheritAttrs: false })

const popoverRef = ref<InstanceType<typeof Popover> | null>(null)

const toggle = (event: Event): void => {
  popoverRef.value?.toggle(event)
}

const show = (event: Event): void => {
  popoverRef.value?.show(event)
}

const hide = (): void => {
  popoverRef.value?.hide()
}

defineExpose({ toggle, show, hide, popoverRef })
</script>

<template>
  <Popover ref="popoverRef" v-bind="$attrs">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Popover>
</template>
