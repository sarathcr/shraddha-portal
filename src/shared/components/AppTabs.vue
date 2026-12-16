<script setup lang="ts">
import Tabs from 'primevue/tabs'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    value?: string | number
    scrollable?: boolean
  }>(),
  {
    value: '',
    scrollable: false,
  },
)

const emit = defineEmits<{
  (e: 'update:value', val: string | number): void
}>()
</script>

<template>
  <Tabs
    v-bind="$attrs"
    :value="value"
    :scrollable="scrollable"
    @update:value="emit('update:value', $event)"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </Tabs>
</template>
