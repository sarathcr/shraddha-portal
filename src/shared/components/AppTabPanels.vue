<script setup lang="ts">
import TabPanels from 'primevue/tabpanels'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <TabPanels v-bind="$attrs">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </TabPanels>
</template>
