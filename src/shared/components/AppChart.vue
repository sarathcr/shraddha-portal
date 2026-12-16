<script setup lang="ts">
import Chart from 'primevue/chart'

defineOptions({ inheritAttrs: false })

defineProps<{
  type?: string
  data?: object
  options?: object
}>()
</script>

<template>
  <Chart v-bind="$attrs" :type="type" :data="data" :options="options" />
</template>
