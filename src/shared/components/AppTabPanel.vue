<script setup lang="ts">
import TabPanel from 'primevue/tabpanel'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    value?: string | number
  }>(),
  {
    value: '',
  },
)
</script>

<template>
  <TabPanel v-bind="$attrs" :value="value">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </TabPanel>
</template>
