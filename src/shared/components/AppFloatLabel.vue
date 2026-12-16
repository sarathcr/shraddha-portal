<script setup lang="ts">
import FloatLabel from 'primevue/floatlabel'

defineOptions({ inheritAttrs: false })

defineProps<{
  variant?: 'over' | 'in' | 'on'
}>()
</script>

<template>
  <FloatLabel v-bind="$attrs" :variant="variant">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </FloatLabel>
</template>
