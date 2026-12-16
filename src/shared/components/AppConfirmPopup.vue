<script setup lang="ts">
import ConfirmPopup from 'primevue/confirmpopup'

defineOptions({ inheritAttrs: false })

defineProps<{
  group?: string
}>()
</script>

<template>
  <ConfirmPopup v-bind="$attrs" :group="group">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </ConfirmPopup>
</template>
